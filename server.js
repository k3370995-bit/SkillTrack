const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname)));

const JWT_SECRET = 'skill_track_secure_jwt_secret_2026';

// In-memory data store
const users = [];
const roadmaps = [];
const topicNodes = [];

function createDynamicRoadmap(rawSubject, category, creatorId) {
  const cleanTitle = rawSubject
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  const encoded = encodeURIComponent(cleanTitle);
  const roadmapId = 'rm_' + Date.now() + '_' + Math.floor(Math.random() * 1000);

  const stages = [
    {
      title: `${cleanTitle}: Foundations & Core Concepts`,
      prerequisite: 'None',
      mins: 120,
      resources: [
        {
          title: `${cleanTitle} Complete Beginner Tutorial`,
          author: 'YouTube Curated',
          type: 'Video',
          description: `Step-by-step video lectures covering core fundamentals of ${cleanTitle}.`,
          url: `https://www.youtube.com/results?search_query=${encoded}+full+course+tutorial`
        }
      ]
    },
    {
      title: `${cleanTitle}: Practical Implementation`,
      prerequisite: `${cleanTitle}: Foundations & Core Concepts`,
      mins: 180,
      resources: [
        {
          title: `${cleanTitle} Hands-on Examples & Code`,
          author: 'GitHub Open Source',
          type: 'Documentation',
          description: `Open-source repositories, code snippets, and practical exercises for ${cleanTitle}.`,
          url: `https://github.com/search?q=${encoded}&type=repositories`
        }
      ]
    }
  ];

  const roadmap = {
    roadmap_id: roadmapId,
    title: cleanTitle,
    category: category || 'On-Demand Subject',
    description: `Dynamically generated learning pathway for ${cleanTitle}.`,
    total_nodes: stages.length,
    created_by: creatorId || 'system'
  };
  roadmaps.push(roadmap);

  stages.forEach((st, index) => {
    topicNodes.push({
      node_id: `${roadmapId}_node_${index + 1}`,
      roadmap_id: roadmapId,
      title: st.title,
      prerequisite: st.prerequisite,
      sequence_order: index + 1,
      resource_links: st.resources,
      estimated_mins: st.mins
    });
  });

  return roadmap;
}

// Seed default users & roadmaps
users.push(
  { user_id: 'usr_admin', username: 'admin_lead', email: 'admin@skilltrack.dev', password_hash: bcrypt.hashSync('Admin@123', 10), role: 'Admin' },
  { user_id: 'usr_student', username: 'khushi_dev', email: 'student@skilltrack.dev', password_hash: bcrypt.hashSync('Student@123', 10), role: 'User' }
);
createDynamicRoadmap('Full Stack Web Development', 'Web Engineering', 'usr_admin');
createDynamicRoadmap('Data Structures & Algorithms', 'Core CS', 'usr_admin');

app.post('/api/register', async (req, res) => {
  const { email, username, rawPassword } = req.body;
  if (!email || !username || !rawPassword) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  if (users.some((u) => u.email === email || u.username === username)) {
    return res.status(400).json({ error: 'Username or email already exists.' });
  }
  const password_hash = await bcrypt.hash(rawPassword, 10);
  const user_id = 'usr_' + Date.now();
  users.push({ user_id, username, email, password_hash, role: 'User' });
  res.status(201).json({ message: 'User registered successfully.', user_id, username, email, role: 'User' });
});

app.post('/api/login', async (req, res) => {
  const { email, rawPassword } = req.body;
  const user = users.find((u) => u.email === email);
  if (!user) return res.status(401).json({ error: 'Invalid credentials.' });
  const match = await bcrypt.compare(rawPassword, user.password_hash);
  if (!match) return res.status(401).json({ error: 'Invalid credentials.' });
  const token = jwt.sign(
    { userId: user.user_id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '2h' }
  );
  res.status(200).json({ message: 'Login successful.', token, role: user.role, username: user.username });
});

app.get('/api/roadmaps/search', (req, res) => {
  const keyword = (req.query.keyword || '').trim().toLowerCase();
  const rows = roadmaps.filter(
    (r) =>
      r.title.toLowerCase().includes(keyword) ||
      r.category.toLowerCase().includes(keyword) ||
      r.description.toLowerCase().includes(keyword)
  );
  if (keyword.length > 0 && rows.length === 0) {
    return res.status(200).json([createDynamicRoadmap(req.query.keyword, 'Dynamic Subject', 'auto_generator')]);
  }
  res.status(200).json(rows);
});

app.get('/api/roadmaps/:roadmapId/nodes', (req, res) => {
  const nodes = topicNodes
    .filter((n) => n.roadmap_id === req.params.roadmapId)
    .sort((a, b) => a.sequence_order - b.sequence_order);
  res.status(200).json(nodes);
});

app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Skill Track Server running on port ${PORT}`);
});
