require('./suite.cjs')(
  require('../dist/EldenRing/index.cjs'),
  { appid: 1245620, executable: 'Game/eldenring.exe' },
)
