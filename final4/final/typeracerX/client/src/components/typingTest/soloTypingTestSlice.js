import { createSlice } from '@reduxjs/toolkit';
import { getRandom } from './../typingModules/typingModules.js';
import { wordList } from './wordlist.js';

export const soloTypingTestSlice = createSlice({
  name: 'soloTypingTest',
  initialState: {
    input: "",
    started: false,
    finished: false,
    startTime: null,
    endTime: null,
    timeLimit: null,
    stats: {
      wpm: 0,
      keystrokes: {
        correct: 0,
        incorrect: 0
      },
      accuracy: 0,
      words: {
        correct: 0,
        incorrect: 0,
      },
    },
    words: [], // Full pool of words
    index: 0, // Index within the full pool
  },
  reducers: {
    generateWords: (state) => {
      const newWords = getRandom(wordList, 20).map(word => ({
        text: word,
        focused: false,
        status: "default",
        ref: null,
      }));
      state.words = state.words.length ? [...state.words, ...newWords] : newWords;
      if (state.index === 0) state.words[0].focused = true; // Only set focus on initial generation
    },

    incrementWord: (state) => {
      if (state.index < state.words.length - 1) {
        state.words[state.index].focused = false;
        state.words[++state.index].focused = true;
        // Generate more words if we're nearing the end of the pool
        if (state.words.length - state.index < 20) {
          const newWords = getRandom(wordList, 20).map(word => ({
            text: word,
            focused: false,
            status: "default",
            ref: null,
          }));
          state.words = [...state.words, ...newWords];
        }
      } else {
        // Reset to start of new batch if we somehow reach the end
        state.words[state.index].focused = false;
        state.index = 0;
        state.words = getRandom(wordList, 20).map(word => ({
          text: word,
          focused: false,
          status: "default",
          ref: null,
        }));
        state.words[0].focused = true;
      }
    },

    classifyWord: (state, action) => {
      const currentWord = state.words[action.payload.index];
      if (action.payload.input === currentWord.text) {
        currentWord.status = "correct";
        state.stats.words.correct++;
        state.stats.keystrokes.correct += currentWord.text.length;
      } else {
        currentWord.status = "incorrect";
        state.stats.words.incorrect++;
        state.stats.keystrokes.incorrect += currentWord.text.length;
      }
    },

    spellCheck: (state, action) => {
      const input = action.payload.input.trim();
      const currentWord = state.words[state.index];
      if (currentWord.text === input) {
        currentWord.status = "correct";
      } else if (input.length > 0) {
        currentWord.status = "incorrect";
      } else {
        currentWord.status = "default";
      }
    },

    resetTest: (state) => {
      state.started = false;
      state.finished = false;
      state.startTime = null;
      state.endTime = null;
      state.timeLimit = null;
      state.stats = {
        wpm: 0,
        keystrokes: { correct: 0, incorrect: 0 },
        accuracy: 0,
        words: { correct: 0, incorrect: 0 }
      };
      state.words = [];
      state.index = 0;
    },

    startTyping: (state) => {
      if (!state.startTime && state.timeLimit) {
        state.started = true;
        state.startTime = Date.now();
      }
    },

    setTimeLimit: (state, action) => {
      state.timeLimit = action.payload;
    },

    finishTest: (state) => {
      if (state.started && !state.finished) {
        state.finished = true;
        state.endTime = Date.now();
        calculateResults(state);
      }
    },
  },
});

const calculateResults = (state) => {
  const timeElapsed = (state.endTime - state.startTime) / 60000; // Convert to minutes
  const totalKeystrokes = state.stats.keystrokes.correct + state.stats.keystrokes.incorrect;
  state.stats.wpm = timeElapsed > 0 ? Math.round(state.stats.words.correct / timeElapsed) : 0;
  state.stats.accuracy = totalKeystrokes > 0 ? Math.round((state.stats.keystrokes.correct / totalKeystrokes) * 100) : 0;
};

export const {
  generateWords,
  incrementWord,
  classifyWord,
  spellCheck,
  resetTest,
  startTyping,
  setTimeLimit,
  finishTest,
} = soloTypingTestSlice.actions;

export const selectWords = state => state.soloTypingTest.words;
export const selectWordIndex = state => state.soloTypingTest.index;
export const selectFinished = state => state.soloTypingTest.finished;
export const selectStats = state => state.soloTypingTest.stats;
export const selectTimeLimit = state => state.soloTypingTest.timeLimit;
export const selectStarted = state => state.soloTypingTest.started;

export default soloTypingTestSlice.reducer;