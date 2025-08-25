// server.js - GEFIXTE Version mit funktionierendem CORS
// OccluBox Label Engraver - Echte 3D Gravur

const express = require('express');
const multer = require('multer');
const cors = require('cors');
const jscad = require('@jscad/modeling');
const { deserializers, serializers } = require('@jscad/io');

// JSCAD Funktionen
const { booleans, primitives, transforms, measurements } = jscad;

// Express Setup
const app = express();
const PORT = process.env.PORT || 3000;

// CORS - GEFIXT! Erlaubt alle Origins
app.use(cors());

// Zusätzliche Headers für maximale Kompatibilität
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Body Parser für JSON
app.use(express.json());

// Multer für Datei-Upload
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// ============ HAUPT-FUNKTIONEN ============

// STL zu JSCAD Geometrie
function stlToGeometry(stlBuffer) {
  try {
    console.log('📥 Parse STL...');
    return deserializers.stl(
      { output: 'geometry', filename: 'model.stl' },
      stlBuffer
    );
  } catch (error) {
    console.error('STL Parse Error:', error);
    throw new Error('STL konnte nicht gelesen werden');
  }
}

// Erstelle Text-Geometrie (vereinfacht)
function createTextGeometry(text, fontSize = 10, depth = 2) {
  console.log(`📝 Erstelle Text: "${text}"`);
  
  const letters = [];
  const spacing = fontSize * 0.8;
  
  // Erstelle Buchstaben als Boxen (vereinfacht für Minimal-Version)
  for (let i = 0; i < text.length; i++) {
    const char = text[i].toUpperCase();
    
    if (char === ' ') continue;
    
    let letterGeom;
    
    // Spezielle Buchstaben
    switch(char) {
      case 'A':
        // A Form
        const aLeft = transforms.rotateZ(-0.2, 
          primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] }));
        const aRight = transforms.rotateZ(0.2,
          primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] }));
        const aCross = primitives.cuboid({ size: [fontSize * 0.4, fontSize * 0.15, depth] });
        letterGeom = booleans.union(
          transforms.translate([-fontSize * 0.2, 0, 0], aLeft),
          transforms.translate([fontSize * 0.2, 0, 0], aRight),
          aCross
        );
        break;
        
      case 'E':
        // E Form
        const eVert = transforms.translate([-fontSize * 0.2, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] }));
        const eTop = transforms.translate([0, fontSize * 0.35, 0],
          primitives.cuboid({ size: [fontSize * 0.45, fontSize * 0.15, depth] }));
        const eMid = primitives.cuboid({ size: [fontSize * 0.35, fontSize * 0.15, depth] });
        const eBot = transforms.translate([0, -fontSize * 0.35, 0],
          primitives.cuboid({ size: [fontSize * 0.45, fontSize * 0.15, depth] }));
        letterGeom = booleans.union(eVert, eTop, eMid, eBot);
        break;
        
      case 'G':
      case 'O':
        // O/G als Zylinder mit Loch
        const outer = primitives.cylinder({ radius: fontSize * 0.4, height: depth, segments: 16 });
        const inner = primitives.cylinder({ radius: fontSize * 0.25, height: depth * 1.1, segments: 16 });
        letterGeom = booleans.subtract(outer, inner);
        if (char === 'G') {
          const gBar = transforms.translate([fontSize * 0.1, 0, 0],
            primitives.cuboid({ size: [fontSize * 0.3, fontSize * 0.15, depth] }));
          letterGeom = booleans.union(letterGeom, gBar);
        }
        break;
        
      case 'H':
        // H Form
        const hLeft = transforms.translate([-fontSize * 0.25, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] }));
        const hRight = transforms.translate([fontSize * 0.25, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] }));
        const hMid = primitives.cuboid({ size: [fontSize * 0.5, fontSize * 0.15, depth] });
        letterGeom = booleans.union(hLeft, hRight, hMid);
        break;
        
      case 'I':
        letterGeom = primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] });
        break;
        
      case 'L':
        // L Form
        const lVert = transforms.translate([-fontSize * 0.2, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] }));
        const lHor = transforms.translate([0, -fontSize * 0.35, 0],
          primitives.cuboid({ size: [fontSize * 0.45, fontSize * 0.15, depth] }));
        letterGeom = booleans.union(lVert, lHor);
        break;
        
      case 'M':
        // M Form
        const mLeft = transforms.translate([-fontSize * 0.3, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] }));
        const mMid1 = transforms.translate([-fontSize * 0.1, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] }));
        const mMid2 = transforms.translate([fontSize * 0.1, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] }));
        const mRight = transforms.translate([fontSize * 0.3, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] }));
        letterGeom = booleans.union(mLeft, mMid1, mMid2, mRight);
        break;
        
      case 'N':
        // N Form
        const nLeft = transforms.translate([-fontSize * 0.25, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] }));
        const nRight = transforms.translate([fontSize * 0.25, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] }));
        const nDiag = transforms.rotateZ(-0.4,
          primitives.cuboid({ size: [fontSize * 0.1, fontSize * 1.2, depth] }));
        letterGeom = booleans.union(nLeft, nRight, nDiag);
        break;
        
      case 'P':
        // P Form  
        const pVert = transforms.translate([-fontSize * 0.2, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] }));
        const pTop = transforms.translate([0, fontSize * 0.25, 0],
          primitives.cuboid({ size: [fontSize * 0.45, fontSize * 0.15, depth] }));
        const pMid = transforms.translate([0, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.45, fontSize * 0.15, depth] }));
        const pRight = transforms.translate([fontSize * 0.15, fontSize * 0.125, 0],
          primitives.cuboid({ size: [fontSize * 0.15, fontSize * 0.25, depth] }));
        letterGeom = booleans.union(pVert, pTop, pMid, pRight);
        break;
        
      case 'R':
        // R Form (wie P + Bein)
        const rP = createTextGeometry('P', fontSize, depth);
        const rLeg = transforms.translate([fontSize * 0.1, -fontSize * 0.3, 0],
          transforms.rotateZ(0.3,
            primitives.cuboid({ size: [fontSize * 0.15, fontSize * 0.5, depth] })));
        letterGeom = booleans.union(rP, rLeg);
        break;
        
      case 'T':
        // T Form
        const tVert = primitives.cuboid({ size: [fontSize * 0.15, fontSize, depth] });
        const tTop = transforms.translate([0, fontSize * 0.35, 0],
          primitives.cuboid({ size: [fontSize * 0.7, fontSize * 0.15, depth] }));
        letterGeom = booleans.union(tVert, tTop);
        break;
        
      case 'W':
        // W Form
        const w1 = transforms.translate([-fontSize * 0.3, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.12, fontSize, depth] }));
        const w2 = transforms.translate([-fontSize * 0.1, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.12, fontSize * 0.7, depth] }));
        const w3 = transforms.translate([fontSize * 0.1, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.12, fontSize * 0.7, depth] }));
        const w4 = transforms.translate([fontSize * 0.3, 0, 0],
          primitives.cuboid({ size: [fontSize * 0.12, fontSize, depth] }));
        letterGeom = booleans.union(w1, w2, w3, w4);
        break;
        
      case '.':
        letterGeom = primitives.cylinder({ radius: fontSize * 0.08, height: depth, segments: 8 });
        break;
        
      default:
        // Standard Box
        letterGeom = primitives.cuboid({ size: [fontSize * 0.5, fontSize, depth] });
    }
    
    if (letterGeom) {
      const positioned = transforms.translate(
        [i * spacing - (text.length * spacing / 2), 0, 0],
        letterGeom
      );
      letters.push(positioned);
    }
  }
  
  return letters.length > 0 ? 
    (letters.length === 1 ? letters[0] : booleans.union(...letters)) : 
    null;
}

// Hauptfunktion: Gravur/Prägung
async function processSTL(stlBuffer, text, options = {}) {
  const { 
    fontSize = 10, 
    depth = 2, 
    operation = 'engrave',
    position = 'top' 
  } = options;
  
  try {
    console.log('🔧 Starte Verarbeitung...');
    
    // 1. STL laden
    const model = stlToGeometry(stlBuffer);
    
    // 2. Text erstellen
    const textGeom = createTextGeometry(text, fontSize, depth);
    if (!textGeom) throw new Error('Text-Geometrie konnte nicht erstellt werden');
    
    // 3. Positionierung
    const bounds = measurements.measureBoundingBox(model);
    const center = [
      (bounds[1][0] + bounds[0][0]) / 2,
      (bounds[1][1] + bounds[0][1]) / 2,
      (bounds[1][2] + bounds[0][2]) / 2
    ];
    
    let positionedText;
    switch(position) {
      case 'top':
        positionedText = transforms.translate(
          [center[0], center[1], bounds[1][2] - depth/2],
          textGeom
        );
        break;
      case 'bottom':
        positionedText = transforms.translate(
          [center[0], center[1], bounds[0][2] + depth/2],
          textGeom
        );
        break;
      default:
        positionedText = transforms.translate(
          [center[0], center[1], center[2]],
          textGeom
        );
    }
    
    // 4. Boolean Operation
    console.log(`⚙️ ${operation === 'engrave' ? 'Graviere' : 'Präge'} Text...`);
    const result = operation === 'engrave' ?
      booleans.subtract(model, positionedText) :
      booleans.union(model, positionedText);
    
    // 5. Export
    console.log('💾 Exportiere STL...');
    const outputSTL = serializers.stl({ binary: true }, result);
    
    console.log('✅ Fertig!');
    return outputSTL;
    
  } catch (error) {
    console.error('❌ Fehler:', error);
    throw error;
  }
}

// ============ API ENDPOINTS ============

// Health Check
app.get('/', (req, res) => {
  res.json({
    status: 'OK',
    service: 'OccluBox Label Engraver (Minimal)',
    version: '1.0.0',
    message: 'API läuft! Nutze POST /engrave für Gravur.',
    cors: 'enabled'
  });
});

// Test Endpoint
app.get('/test', (req, res) => {
  res.json({
    message: 'Test erfolgreich!',
    timestamp: new Date().toISOString()
  });
});

// Gravur Endpoint
app.post('/engrave', upload.single('stl'), async (req, res) => {
  console.log('\n=== Neue Anfrage ===');
  console.log('Origin:', req.headers.origin);
  
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Keine STL-Datei' });
    }
    
    const {
      text = 'TEST',
      fontSize = '10',
      depth = '2',
      operation = 'engrave',
      position = 'top'
    } = req.body;
    
    console.log('Parameter:', { text, fontSize, depth, operation, position });
    
    const result = await processSTL(req.file.buffer, text, {
      fontSize: parseFloat(fontSize),
      depth: parseFloat(depth),
      operation,
      position
    });
    
    // Sende Ergebnis mit expliziten Headers
    res.set({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${operation}_${text}_${Date.now()}.stl"`,
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    
    res.send(Buffer.from(result));
    console.log('✅ STL gesendet');
    
  } catch (error) {
    console.error('Fehler:', error);
    res.status(500).json({ 
      error: 'Verarbeitungsfehler', 
      message: error.message 
    });
  }
});

// OPTIONS Handler für CORS Preflight
app.options('*', (req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.sendStatus(200);
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint nicht gefunden' });
});

// Server starten
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔════════════════════════════════════════╗
║   OccluBox Engraver (Minimal)         ║
║   Port: ${PORT}                          ║
║   Status: BEREIT                       ║
║   CORS: AKTIVIERT                      ║
╚════════════════════════════════════════╝
  `);
});

// Graceful Shutdown
process.on('SIGTERM', () => {
  server.close(() => {
    console.log('Server beendet');
  });
});
