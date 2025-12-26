import { createSlice } from '@reduxjs/toolkit';
import { getRandom } from './../typingModules/typingModules.js';
import { wordList } from './wordlist.js';

export const typingTestSlice = createSlice({
  name: 'typingTest',
  initialState: {
    input: "",
    started: false,
    finished: false,
    raceStarted: false,
    waitingForPlayers: true,
    startTime: null,
    countdownActive: false,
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
    words: [],
    index: 0,
    isWinner: null,
  },
  reducers: {
    generateWords: (state) => {
      state.words = [];
      state.index = 0;

      let randomwords = getRandom(wordList, 20);
      for (let word in randomwords) {
        let wordObj = {
          text: randomwords[word],
          focused: false,
          status: "default",
          ref: null,
        };
        randomwords[word] = wordObj;
      }

      randomwords[0].focused = true;
      state.words = randomwords;
    },

    incrementWord: (state) => {
      if (state.index < state.words.length - 1) {
        state.words[state.index].focused = false;
        state.words[++state.index].focused = true;
      } else {
        state.index = 0;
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
      state.raceStarted = false;
      state.waitingForPlayers = true;
      state.startTime = null;
      state.countdownActive = false;
      state.stats = {
        wpm: 0,
        keystrokes: { correct: 0, incorrect: 0 },
        accuracy: 0,
        words: { correct: 0, incorrect: 0 }
      };
      state.words = [];
      state.index = 0;
      state.isWinner = null;
    },

    startTyping: (state) => {
      if (!state.startTime && state.raceStarted) {
        state.started = true;
        state.startTime = Date.now();
      }
    },

    startRace: (state, action) => {
      state.raceStarted = true;
      state.waitingForPlayers = false;
      state.countdownActive = false;
      state.startTime = action.payload;
    },

    endRace: (state, action) => {
      const { endTime, isWinner } = action.payload;
      state.finished = true;
      state.startTime = state.startTime || Date.now();
      state.isWinner = isWinner;
      calculateResultsAtTime(state, endTime);
    },

    startCountdown: (state) => {
      state.countdownActive = true;
    },

    resetCountdown: (state) => {
      state.countdownActive = false;
    },
  },
});

const calculateResultsAtTime = (state, endTime) => {
  const timeElapsed = (endTime - state.startTime) / 60000;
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
  startRace,
  endRace,
  startCountdown,
  resetCountdown,
} = typingTestSlice.actions;

export const selectWords = state => state.typingTest.words;
export const selectWordIndex = state => state.typingTest.index;
export const selectFinished = state => state.typingTest.finished;
export const selectStats = state => state.typingTest.stats;
export const selectIsWinner = state => state.typingTest.isWinner;
export const selectWaitingForPlayers = state => state.typingTest.waitingForPlayers;
export const selectCountdownActive = state => state.typingTest.countdownActive;

export default typingTestSlice.reducer;