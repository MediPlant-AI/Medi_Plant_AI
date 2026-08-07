import React, {useState, useRef, useEffect} from 'react';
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
} from 'react-native';
import Tts from 'react-native-tts';
import {mockPlants} from '../data/mockPlants';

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

export default function VoiceAssistantScreen() {
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [status, setStatus] = useState('idle'); // idle, listening, processing, speaking
  const [textInput, setTextInput] = useState('');
  
  const scrollViewRef = useRef(null);

  // Initialize Text-To-Speech settings
  useEffect(() => {
    try {
      Tts.getInitStatus().then(() => {
        Tts.setDefaultLanguage('en-US');
        Tts.setDefaultRate(0.5);
      });
      
      // Stop speech synthesis on unmount
      return () => {
        Tts.stop();
      };
    } catch (err) {
      console.warn('TTS not configured or unsupported on this device', err);
    }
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

    // Simulating chatbot model latency
    await new Promise((resolve) => setTimeout(resolve, 1400));

    const lower = question.toLowerCase();
    const matchedPlant = mockPlants.find((plant) =>
      lower.includes(plant.commonName.toLowerCase())
    );

    let answer = '';
    if (matchedPlant) {
      answer = `${matchedPlant.commonName} (${matchedPlant.scientificName}) is traditionally used for: ${matchedPlant.benefits
        .slice(0, 2)
        .join(' and ')
        .toLowerCase()}. ${matchedPlant.safety[0]}.`;
    } else {
      answer = "That's a great question! I'm trained to provide detailed traditional info on plants like Tulsi, Neem, Aloe Vera, Ashwagandha, and Turmeric.";
    }

    setMessages((prev) => [...prev, {id: `a-${Date.now()}`, role: 'assistant', text: answer}]);
    speak(answer);
  };

  const handleMicClick = async () => {
    if (status === 'listening') {
      setStatus('processing');
      // Simulate listening stop and transcription output
      const sampleQueries = [
        'How do I use Neem for skin care?',
        'Is Ashwagandha safe during pregnancy?',
        'What is Aloe Vera used for?',
      ];
      const selectedQuery = sampleQueries[Math.floor(Math.random() * sampleQueries.length)];
      respondTo(selectedQuery);
      return;
    }

    if (status !== 'idle' && status !== 'speaking') return;

    Tts.stop();
    setStatus('listening');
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
              <ActivityIndicator size="small" color="#1FA35F" />
              <Text style={styles.thinkingText}>Thinking...</Text>
            </View>
          )}
        </ScrollView>

        {/* Footer Voice Action Bar */}
        <View style={styles.footerBar}>
          <Text style={styles.statusText}>
            {status === 'idle' && 'Tap mic to talk'}
            {status === 'listening' && 'Listening... Tap to stop'}
            {status === 'processing' && 'Understanding Intent...'}
            {status === 'speaking' && 'Speaking answer out loud...'}
          </Text>

          {/* Waveform graphic container */}
          {(status === 'listening' || status === 'speaking') && (
            <View style={styles.waveformContainer}>
              <View style={[styles.waveBar, {height: 18}]} />
              <View style={[styles.waveBar, {height: 32}]} />
              <View style={[styles.waveBar, {height: 24}]} />
              <View style={[styles.waveBar, {height: 40}]} />
              <View style={[styles.waveBar, {height: 16}]} />
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.micBtn,
              status === 'listening' ? styles.micBtnActive : styles.micBtnIdle,
            ]}
            onPress={handleMicClick}
            disabled={status === 'processing'}>
            <Text style={styles.micIcon}>{status === 'listening' ? '◼' : '🎤'}</Text>
          </TouchableOpacity>

          {/* Text fallback row */}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.textInput}
              value={textInput}
              onChangeText={setTextInput}
              placeholder="Or type a question..."
              placeholderTextColor="#AEB9C9"
              onSubmitEditing={handleTextSubmit}
              disabled={status === 'processing'}
            />
            <TouchableOpacity
              style={styles.sendBtn}
              onPress={handleTextSubmit}
              disabled={!textInput.trim() || status === 'processing'}>
              <Text style={styles.sendIcon}>➔</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7F6',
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
    backgroundColor: '#1FA35F', // web brand 600
    alignSelf: 'flex-end',
  },
  assistantBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6EAE8',
    alignSelf: 'flex-start',
  },
  userText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 18,
  },
  assistantText: {
    color: '#2E3B52',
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
    color: '#7C8AA0',
    fontSize: 12,
    marginLeft: 6,
  },
  footerBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderColor: '#E6EAE8',
    padding: 16,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 11,
    color: '#7C8AA0',
    fontWeight: 'bold',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  micBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#0F2B1D',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  micBtnIdle: {
    backgroundColor: '#1FA35F',
  },
  micBtnActive: {
    backgroundColor: '#EB5757',
  },
  micIcon: {
    fontSize: 24,
    color: '#FFFFFF',
  },
  inputRow: {
    flexDirection: 'row',
    width: '100%',
  },
  textInput: {
    flex: 1,
    backgroundColor: '#F5F7F6',
    borderWidth: 1,
    borderColor: '#E6EAE8',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#2E3B52',
    marginRight: 8,
  },
  sendBtn: {
    backgroundColor: '#141B29',
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendIcon: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    marginBottom: 10,
  },
  waveBar: {
    width: 6,
    backgroundColor: '#1FA35F',
    borderRadius: 3,
    marginHorizontal: 3,
  },
});
