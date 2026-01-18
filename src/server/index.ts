import express from 'express';
import { GameInitResponse, SubmitWordResponse, GameEndResponse, SubmitWordRequest } from '../shared/types/api';
import { redis, reddit, createServer, context, getServerPort } from '@devvit/web/server';
import { createPost } from './core/post';

const app = express();

// Middleware for JSON body parsing
app.use(express.json());
// Middleware for URL-encoded body parsing
app.use(express.urlencoded({ extended: true }));
// Middleware for plain text body parsing
app.use(express.text());

const router = express.Router();

// Simple word list for validation (in production, you'd use a proper dictionary API)
const VALID_WORDS = new Set([
  // 3-letter words
  'cat', 'dog', 'bat', 'rat', 'hat', 'mat', 'sat', 'fat', 'pat', 'vat',
  'car', 'bar', 'far', 'jar', 'tar', 'war', 'art', 'eat', 'tea', 'sea',
  'bee', 'see', 'fee', 'red', 'bed', 'fed', 'led', 'wed', 'net', 'bet',
  'get', 'let', 'met', 'pet', 'set', 'wet', 'yet', 'cut', 'but', 'gut',
  'hut', 'jut', 'nut', 'put', 'rut', 'shut', 'tut', 'hot', 'lot', 'not',
  'pot', 'rot', 'tot', 'got', 'dot', 'cot', 'bot', 'top', 'hop', 'mop',
  'pop', 'cop', 'sop', 'lop', 'nop', 'hit', 'bit', 'fit', 'kit', 'lit',
  'pit', 'sit', 'wit', 'mit', 'grit', 'spit', 'quit', 'knit', 'flit',
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had',
  'her', 'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his',
  'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy',
  'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use', 'run', 'sun',
  'fun', 'gun', 'bun', 'nun', 'pun', 'won', 'son', 'ton', 'con', 'don',
  'ion', 'log', 'fog', 'hog', 'jog', 'cog', 'bog', 'big', 'dig', 'fig',
  'jig', 'pig', 'rig', 'wig', 'bag', 'gag', 'hag', 'jag', 'lag', 'nag',
  'rag', 'sag', 'tag', 'wag', 'bug', 'dug', 'hug', 'jug', 'lug', 'mug',
  'pug', 'rug', 'tug', 'leg', 'beg', 'keg', 'peg', 'egg', 'age', 'cage',
  'page', 'rage', 'sage', 'wage', 'ice', 'ace', 'race', 'face', 'pace',
  'lace', 'mace', 'nice', 'rice', 'dice', 'mice', 'vice', 'once', 'dance',
  // Words from your specific grid (V,M,H,O,N,R,T,L,B,U,C)
  'oh', 'no', 'to', 'on', 'or', 'lo', 'ho', 'un', 'ut', 'nu',
  'mob', 'rob', 'cob', 'lob', 'nob', 'hob', 'orb', 'hub', 'rub', 'cub',
  'tub', 'nub', 'bun', 'cur', 'our', 'nor', 'tor', 'cor', 'rum', 'hum',
  'cum', 'gum', 'sum', 'mum', 'nun', 'run', 'bur', 'fur', 'urn', 'turn',
  'burn', 'churn', 'learn', 'stern', 'tern', 'fern', 'barn', 'yarn', 'warn',
  'darn', 'earn', 'torn', 'born', 'corn', 'horn', 'morn', 'worn', 'lorn',
  'moth', 'both', 'loth', 'cloth', 'broth', 'froth', 'sloth', 'growth',
  'north', 'worth', 'forth', 'birth', 'girth', 'mirth', 'earth', 'berth',
  'club', 'bulb', 'curb', 'herb', 'verb', 'absorb', 'disturb', 'blurb',
  'hunt', 'bunt', 'punt', 'runt', 'grunt', 'blunt', 'stunt', 'shunt',
  'cult', 'mult', 'adult', 'result', 'insult', 'consult', 'assault',
  
  // 4-letter words
  'volt', 'bolt', 'colt', 'jolt', 'molt', 'hold', 'cold', 'fold', 'gold',
  'bold', 'sold', 'told', 'mold', 'hole', 'mole', 'pole', 'role', 'sole',
  'cole', 'dole', 'bole', 'home', 'come', 'dome', 'some', 'tome', 'rome',
  'bone', 'cone', 'done', 'gone', 'hone', 'lone', 'none', 'tone', 'zone',
  'hope', 'cope', 'dope', 'mope', 'nope', 'pope', 'rope', 'lope', 'more',
  'bore', 'core', 'fore', 'gore', 'lore', 'pore', 'sore', 'tore', 'wore',
  'move', 'love', 'dove', 'cove', 'rove', 'wove', 'above', 'prove', 'grove',
  'time', 'lime', 'dime', 'mime', 'chime', 'crime', 'prime', 'grime',
  'name', 'came', 'dame', 'fame', 'game', 'lame', 'same', 'tame', 'blame',
  'flame', 'frame', 'shame', 'line', 'mine', 'nine', 'pine', 'vine', 'wine',
  'dine', 'fine', 'sine', 'tine', 'shine', 'spine', 'whine', 'brine',
  'life', 'wife', 'rife', 'knife', 'strife', 'like', 'bike', 'hike', 'mike',
  'pike', 'take', 'bake', 'cake', 'fake', 'lake', 'make', 'rake', 'sake',
  'wake', 'brake', 'drake', 'flake', 'quake', 'shake', 'snake', 'stake',
  'blue', 'true', 'glue', 'clue', 'due', 'sue', 'hue', 'cue', 'rue',
  'tree', 'free', 'three', 'green', 'clean', 'mean', 'bean', 'lean',
  'read', 'head', 'dead', 'lead', 'bread', 'thread', 'spread', 'dread',
  'turn', 'burn', 'churn', 'learn', 'stern', 'tern', 'fern', 'barn',
  'yarn', 'warn', 'darn', 'earn', 'torn', 'born', 'corn', 'horn', 'morn',
  'worn', 'port', 'fort', 'sort', 'mort', 'tort', 'court', 'short', 'sport',
  'part', 'cart', 'dart', 'hart', 'mart', 'tart', 'wart', 'start', 'smart',
  'chart', 'heart', 'apart', 'alert', 'bert', 'cert', 'dirt', 'hurt',
  'shirt', 'skirt', 'flirt', 'squirt', 'work', 'fork', 'cork', 'pork',
  'york', 'mark', 'bark', 'dark', 'hark', 'lark', 'park', 'shark', 'spark',
  'stark', 'clerk', 'jerk', 'perk', 'term', 'firm', 'germ', 'worm', 'form',
  'norm', 'dorm', 'warm', 'harm', 'farm', 'charm', 'alarm', 'swarm',
  
  // 5+ letter words
  'light', 'night', 'right', 'sight', 'might', 'fight', 'tight', 'bright',
  'flight', 'fright', 'height', 'weight', 'eight', 'thought', 'brought',
  'caught', 'taught', 'laugh', 'rough', 'tough', 'enough', 'cough',
  'house', 'mouse', 'louse', 'rouse', 'douse', 'spouse', 'grouse',
  'horse', 'morse', 'worse', 'nurse', 'purse', 'curse', 'verse', 'terse',
  'force', 'source', 'course', 'coarse', 'hoarse', 'endorse', 'divorce',
  'voice', 'choice', 'rejoice', 'invoice', 'notice', 'office', 'police',
  'twice', 'thrice', 'device', 'advice', 'novice', 'service', 'justice',
  'practice', 'surface', 'palace', 'place', 'space', 'grace', 'trace',
  'brace', 'embrace', 'replace', 'displace', 'interface', 'preface'
]);

// Generate daily grid based on date seed
function generateDailyGrid(dateString: string): string[][] {
  const seed = dateString.split('-').reduce((acc, part) => acc + parseInt(part), 0);
  const random = (seed: number) => {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
  };
  
  const vowels = 'AEIOU';
  const consonants = 'BCDFGHJKLMNPQRSTVWXYZ';
  
  const grid: string[][] = [];
  let currentSeed = seed;
  
  for (let i = 0; i < 4; i++) {
    const row: string[] = [];
    for (let j = 0; j < 4; j++) {
      currentSeed++;
      // Bias towards vowels (30% chance) for better word formation
      const isVowel = random(currentSeed) < 0.3;
      const letterSet = isVowel ? vowels : consonants;
      const letterIndex = Math.floor(random(currentSeed + 1) * letterSet.length);
      row.push(letterSet[letterIndex]);
    }
    grid.push(row);
  }
  
  return grid;
}

// Check if positions form a valid path (adjacent letters)
function isValidPath(positions: { row: number; col: number }[]): boolean {
  if (positions.length < 2) return true;
  
  for (let i = 1; i < positions.length; i++) {
    const prev = positions[i - 1];
    const curr = positions[i];
    if (!prev || !curr) return false;
    
    const rowDiff = Math.abs(curr.row - prev.row);
    const colDiff = Math.abs(curr.col - prev.col);
    
    // Adjacent means difference of at most 1 in both row and col
    if (rowDiff > 1 || colDiff > 1) return false;
    // Can't use the same position twice
    if (rowDiff === 0 && colDiff === 0) return false;
  }
  
  // Check for duplicate positions
  const positionSet = new Set(positions.map(p => `${p.row},${p.col}`));
  return positionSet.size === positions.length;
}

router.get<{}, GameInitResponse | { status: string; message: string }>(
  '/api/game-init',
  async (_req, res): Promise<void> => {
    const { postId } = context;

    if (!postId) {
      console.error('API Game Init Error: postId not found in devvit context');
      res.status(400).json({
        status: 'error',
        message: 'postId is required but missing from context',
      });
      return;
    }

    try {
      const username = await reddit.getCurrentUsername();
      console.log('Reddit username:', username); // Debug log
      const finalUsername = username || 'Player';
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const grid = generateDailyGrid(today);
      
      // Get user's score for today
      const scoreKey = `score:${today}:${finalUsername}`;
      const userScore = await redis.get(scoreKey);

      res.json({
        type: 'game-init',
        postId: postId,
        username: finalUsername,
        grid: grid,
        dailyDate: today,
        userScore: userScore ? parseInt(userScore) : 0,
        timeLimit: 90 // 90 seconds
      });
    } catch (error) {
      console.error(`API Game Init Error for post ${postId}:`, error);
      let errorMessage = 'Unknown error during initialization';
      if (error instanceof Error) {
        errorMessage = `Initialization failed: ${error.message}`;
      }
      res.status(400).json({ status: 'error', message: errorMessage });
    }
  }
);

router.post<{}, SubmitWordResponse | { status: string; message: string }, SubmitWordRequest>(
  '/api/submit-word',
  async (req, res): Promise<void> => {
    const { postId } = context;
    if (!postId) {
      res.status(400).json({
        status: 'error',
        message: 'postId is required',
      });
      return;
    }

    try {
      const { word, positions } = req.body;
      const username = (await reddit.getCurrentUsername()) || 'Player';
      const today = new Date().toISOString().split('T')[0];
      
      // Validate word formation
      if (!word || !positions || positions.length === 0) {
        res.json({
          type: 'word-submit',
          valid: false,
          word: word || '',
          points: 0,
          totalScore: 0,
          message: 'Invalid word or positions'
        });
        return;
      }

      // Check if positions form a valid path
      if (!isValidPath(positions)) {
        res.json({
          type: 'word-submit',
          valid: false,
          word: word,
          points: 0,
          totalScore: 0,
          message: 'Letters must be adjacent'
        });
        return;
      }

      // Generate today's grid to verify positions
      const grid = generateDailyGrid(today);
      
      // Verify the word matches the grid positions
      let gridWord = '';
      for (const pos of positions) {
        if (pos.row < 0 || pos.row >= 4 || pos.col < 0 || pos.col >= 4) {
          res.json({
            type: 'word-submit',
            valid: false,
            word: word,
            points: 0,
            totalScore: 0,
            message: 'Invalid grid position'
          });
          return;
        }
        gridWord += grid[pos.row][pos.col];
      }

      if (gridWord.toLowerCase() !== word.toLowerCase()) {
        res.json({
          type: 'word-submit',
          valid: false,
          word: word,
          points: 0,
          totalScore: 0,
          message: 'Word does not match selected letters'
        });
        return;
      }

      // Check if word is valid (minimum 3 letters)
      if (word.length < 3) {
        res.json({
          type: 'word-submit',
          valid: false,
          word: word,
          points: 0,
          totalScore: 0,
          message: 'Word must be at least 3 letters'
        });
        return;
      }

      // Check if word is in dictionary
      if (!VALID_WORDS.has(word.toLowerCase())) {
        res.json({
          type: 'word-submit',
          valid: false,
          word: word,
          points: 0,
          totalScore: 0,
          message: 'Word not found in dictionary'
        });
        return;
      }

      // Check if word was already used today by this user
      const usedWordsKey = `used:${today}:${username}`;
      const usedWords = await redis.get(usedWordsKey);
      const usedWordsSet = usedWords ? new Set(JSON.parse(usedWords)) : new Set();
      
      if (usedWordsSet.has(word.toLowerCase())) {
        res.json({
          type: 'word-submit',
          valid: false,
          word: word,
          points: 0,
          totalScore: 0,
          message: 'Word already used today'
        });
        return;
      }

      // Word is valid! Calculate points and update score
      const points = word.length; // 1 point per letter
      usedWordsSet.add(word.toLowerCase());
      
      const scoreKey = `score:${today}:${username}`;
      const newScore = await redis.incrBy(scoreKey, points);
      
      // Update used words
      await redis.set(usedWordsKey, JSON.stringify([...usedWordsSet]));
      
      // Set expiration for tomorrow (cleanup old data)
      await redis.expire(scoreKey, 86400 * 2); // 2 days
      await redis.expire(usedWordsKey, 86400 * 2);

      res.json({
        type: 'word-submit',
        valid: true,
        word: word,
        points: points,
        totalScore: newScore,
        message: `+${points} points!`
      });
    } catch (error) {
      console.error(`API Submit Word Error:`, error);
      res.status(400).json({ status: 'error', message: 'Failed to submit word' });
    }
  }
);

router.post<{}, GameEndResponse | { status: string; message: string }>(
  '/api/game-end',
  async (_req, res): Promise<void> => {
    const { postId } = context;
    if (!postId) {
      res.status(400).json({
        status: 'error',
        message: 'postId is required',
      });
      return;
    }

    try {
      const username = (await reddit.getCurrentUsername()) || 'Player';
      const today = new Date().toISOString().split('T')[0];
      const scoreKey = `score:${today}:${username}`;
      const finalScore = await redis.get(scoreKey);

      res.json({
        type: 'game-end',
        finalScore: finalScore ? parseInt(finalScore) : 0,
        username: username,
        dailyDate: today
      });
    } catch (error) {
      console.error(`API Game End Error:`, error);
      res.status(400).json({ status: 'error', message: 'Failed to end game' });
    }
  }
);

router.post('/internal/on-app-install', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();

    res.json({
      status: 'success',
      message: `Post created in subreddit ${context.subredditName} with id ${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({
      status: 'error',
      message: 'Failed to create post',
    });
  }
});

router.post('/internal/menu/post-create', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();

    res.json({
      navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({
      status: 'error',
      message: 'Failed to create post',
    });
  }
});

// Use router middleware
app.use(router);

// Get port from environment variable with fallback
const port = getServerPort();

const server = createServer(app);
server.on('error', (err) => console.error(`server error; ${err.stack}`));
server.listen(port);
