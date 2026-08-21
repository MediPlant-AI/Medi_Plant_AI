import React, {useState, useRef, useEffect} from 'react';
import {useTheme} from '../context/ThemeContext';
import {useLanguage} from '../context/LanguageContext';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  PermissionsAndroid,
  Alert,
} from 'react-native';
import Tts from 'react-native-tts';
import Voice from '@react-native-voice/voice';
import { supabase } from '../lib/supabaseClient';

const INITIAL_MESSAGES = [
  {
    id: 'seed-1',
    role: 'user',
    text: 'What are the benefits of Tulsi?',
  },
  {
    id: 'seed-2',
    role: 'assistant',
    text: 'Tulsi is traditionally used for respiratory support, easing stress as a natural adaptogen, and boosting immunity thanks to its antioxidant compounds.',
  },
];

const requestMicrophonePermission = async () => {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: 'Microphone Permission',
          message: 'MediPlant needs access to your microphone to recognize your voice.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        },
      );
      if (granted === PermissionsAndroid.RESULTS.DENIED) {
        Alert.alert('Permission Denied', 'Microphone access is required to use voice assistant.');
        return false;
      }
      if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
        Alert.alert('Permission Denied', 'Microphone access is permanently denied. Please enable it in system settings.');
        return false;
      }
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn('Failed to request microphone permission', err);
      return false;
    }
  }
  return true;
};

export default function VoiceAssistantScreen() {
  const {colors} = useTheme();
  const {t} = useLanguage();
  const styles = makeStyles(colors);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [status, setStatus] = useState('idle'); // idle, listening, processing, speaking
  const [textInput, setTextInput] = useState('');
  
  const scrollViewRef = useRef(null);

  // Keep a reference to respondTo to avoid stale closures in event listeners
  const respondToRef = useRef(null);

  // Initialize Text-To-Speech settings and Voice listeners
  useEffect(() => {
    try {
      Tts.getInitStatus().then(() => {
        Tts.setDefaultLanguage('en-US');
        Tts.setDefaultRate(0.5);
      });
    } catch (err) {
      console.warn('TTS not configured or unsupported on this device', err);
    }

    Voice.onSpeechStart = () => {
      setStatus('listening');
    };
    
    Voice.onSpeechEnd = () => {
      setStatus('processing');
    };
    
    Voice.onSpeechResults = (e) => {
      if (e.value && e.value.length > 0) {
        const recognizedText = e.value[0];
        if (respondToRef.current) {
          respondToRef.current(recognizedText);
        }
      } else {
        setStatus('idle');
      }
    };
    
    Voice.onSpeechError = (e) => {
      console.warn('Voice Speech Error: ', e);
      setStatus('idle');
    };
    
    // Stop speech synthesis and voice recognition on unmount
    return () => {
      try {
        Tts.stop();
      } catch (e) {
        console.warn('Error stopping TTS', e);
      }
      try {
        Voice.destroy().then(Voice.removeAllListeners);
      } catch (e) {
        console.warn('Error destroying Voice', e);
      }
    };
  }, []);

  const speak = (text) => {
    try {
      Tts.stop();
      Tts.speak(text);
      setStatus('speaking');
      
      // Reset status to idle after approximate duration
      const wordCount = text.split(' ').length;
      const readDuration = (wordCount / 2.5) * 1000; // estimated read duration
      setTimeout(() => {
        setStatus('idle');
      }, readDuration);
    } catch (e) {
      console.warn('TTS speak error', e);
      setStatus('idle');
    }
  };

  const respondTo = async (question) => {
    if (!question.trim()) return;

    setMessages((prev) => [...prev, {id: `u-${Date.now()}`, role: 'user', text: question}]);
    setStatus('processing');

    const lower = question.toLowerCase();
    
    // Fetch matching plant context from Supabase (to ground the prompt)
    let matchedPlant = null;
    try {
      const { data: allPlants, error } = await supabase
        .from('plants')
        .select('*');
        
      if (!error && allPlants) {
        matchedPlant = allPlants.find((plant) =>
          lower.includes((plant.common_name || '').toLowerCase()) ||
          lower.includes((plant.scientific_name || '').toLowerCase())
        );
      }
    } catch (err) {
      console.warn('Error fetching from Supabase for voice assistant:', err);
    }

    let answer = '';
    try {
      // Call Supabase Edge Function: ask-gemini
      const { data, error: functionError } = await supabase.functions.invoke('ask-gemini', {
        body: {
          question: question,
          plantContext: matchedPlant,
        },
      });

      if (functionError) {
        throw functionError;
      }

      if (data && data.answer) {
        answer = data.answer;
      } else {
        throw new Error('No answer field in Gemini function response');
      }
    } catch (err) {
      console.warn('Gemini Edge Function failed, falling back to local database response:', err);
      // Fallback response if Edge Function call fails
      if (matchedPlant) {
        const benefits = matchedPlant.benefits || [];
        const benefitsText = benefits.length > 0 ? benefits.slice(0, 2).join(' and ').toLowerCase() : 'various traditional purposes';
        const safetyText = (matchedPlant.safety && matchedPlant.safety.length > 0) ? ` ${matchedPlant.safety[0]}.` : '';
        
        answer = `${matchedPlant.common_name} (${matchedPlant.scientific_name}) is traditionally used for: ${benefitsText}.${safetyText}`;
      } else {
        answer = "That's a great question! I'm trained to provide detailed traditional info on plants like Tulsi, Neem, Aloe Vera, Ashwagandha, and Turmeric.";
      }
    }

    setMessages((prev) => [...prev, {id: `a-${Date.now()}`, role: 'assistant', text: answer}]);
    speak(answer);
  };

  // Keep respondToRef updated with the latest respondTo definition
  useEffect(() => {
    respondToRef.current = respondTo;
  }, [respondTo]);

  const handleMicClick = async () => {
    if (status === 'listening') {
      try {
        await Voice.stop();
      } catch (e) {
        console.warn('Failed to stop voice recognition', e);
        setStatus('idle');
      }
      return;
    }

    if (status !== 'idle' && status !== 'speaking') return;

    try {
      const hasPermission = await requestMicrophonePermission();
      if (!hasPermission) {
        console.warn('Microphone permission not granted');
        return;
      }
      Tts.stop();
      setStatus('listening');
      await Voice.start('en-US');
    } catch (e) {
      console.warn('Failed to start voice recognition', e);
      setStatus('idle');
    }
  };

  const handleTextSubmit = () => {
    const question = textInput.trim();
    if (!question || status === 'processing') return;
    setTextInput('');
    respondTo(question);
  };

  return (
    <KeyboardAvoidingView
      style={{flex: 1}}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}>
      <View style={styles.container}>
        {/* Messages list */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.messageScroll}
          contentContainerStyle={styles.scrollContent}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({animated: true})}>
          {messages.map((m) => (
            <View
              key={m.id}
              style={[
                styles.messageBubble,
                m.role === 'user' ? styles.userBubble : styles.assistantBubble,
              ]}>
              <Text style={m.role === 'user' ? styles.userText : styles.assistantText}>
                {m.text}
              </Text>
            </View>
          ))}

          {status === 'processing' && (
            <View style={styles.thinkingContainer}>
              <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.thinkingText}>{t('voice_thinking', 'Thinking...')}</Text>
            </View>
          )}
        </ScrollView>

        {/* Footer Voice Action Bar (ChatGPT-style interface) */}
        <View style={styles.footerBar}>
          {/* Status & Waveform Header */}
          <View style={styles.statusRow}>
            <Text style={styles.statusText}>
              {status === 'idle' && t('voice_tap_mic', 'Tap mic to talk')}
              {status === 'listening' && t('voice_listening', 'Listening... Tap to stop')}
              {status === 'processing' && t('voice_processing', 'Understanding Intent...')}
              {status === 'speaking' && t('voice_speaking', 'Speaking answer out loud...')}
            </Text>

            {(status === 'listening' || status === 'speaking') && (
              <View style={styles.waveformContainer}>
                <View style={[styles.waveBar, {height: 10}]} />
                <View style={[styles.waveBar, {height: 18}]} />
                <View style={[styles.waveBar, {height: 14}]} />
                <View style={[styles.waveBar, {height: 22}]} />
                <View style={[styles.waveBar, {height: 10}]} />
              </View>
            )}
          </View>

          {/* Integrated Input Bar */}
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.textInput}
              value={textInput}
              onChangeText={setTextInput}
              placeholder={t('voice_type_placeholder', 'Or type a question...')}
              placeholderTextColor={colors.placeholder}
              onSubmitEditing={handleTextSubmit}
              editable={status !== 'processing'}
            />

            {/* Mic button right next to input field */}
            <TouchableOpacity
              style={[
                styles.iconBtn,
                status === 'listening' ? styles.micBtnActive : styles.micBtnIdle,
              ]}
              onPress={handleMicClick}
              disabled={status === 'processing'}
              activeOpacity={0.8}>
              <Text style={styles.micIconInline}>{status === 'listening' ? '◼' : '🎤'}</Text>
            </TouchableOpacity>

            {/* Send button when typing text */}
            {textInput.trim().length > 0 && (
              <TouchableOpacity
                style={[styles.iconBtn, styles.sendBtnInline]}
                onPress={handleTextSubmit}
                disabled={status === 'processing'}
                activeOpacity={0.8}>
                <Text style={styles.sendIconInline}>➔</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  chatContainer: {
    flex: 1,
    padding: 16,
  },
  messageScroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  messageBubble: {
    borderRadius: 16,
    padding: 12,
    maxWidth: '80%',
    marginBottom: 12,
  },
  userBubble: {
    backgroundColor: colors.primary,
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  userText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 18,
  },
  assistantText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 18,
  },
  thinkingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 6,
    marginTop: 6,
  },
  thinkingText: {
    color: colors.textMuted,
    fontSize: 12,
    marginLeft: 6,
  },
  footerBar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  statusText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 20,
  },
  waveBar: {
    width: 3,
    backgroundColor: colors.primary,
    borderRadius: 2,
    marginHorizontal: 2,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 8 : 6,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },
  micBtnIdle: {
    backgroundColor: colors.primary,
  },
  micBtnActive: {
    backgroundColor: colors.danger,
  },
  micIconInline: {
    fontSize: 16,
    color: '#FFFFFF',
  },
  sendBtnInline: {
    backgroundColor: colors.primary,
  },
  sendIconInline: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
