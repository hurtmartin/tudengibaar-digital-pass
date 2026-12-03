import placeholder from '../assets/planets/planet_placeholder.png'

const LAYOUT = [
  { x: 22, y: 12, size: 26 },
  { x: 74, y: 22, size: 22 },
  { x: 30, y: 35, size: 24 },
  { x: 74, y: 46, size: 26 },
  { x: 26, y: 58, size: 22 },
  { x: 72, y: 69, size: 24 },
  { x: 28, y: 81, size: 26 },
  { x: 70, y: 92, size: 28 },
]

const ANSWER_HASHES = [
  [
    '88301adac4b151bd48a405ba4c7a35c1e130017450619f50b6500f1e0dbfeae1',
    'e6da7e640020cd8e825e30f052b7e4fe469afa1e46cb8c6fe9304bd626954868',
  ],
  [
    'b8b22aedc372aa891df895be9a7626e6d9ddc6d39ba85d202ca68de8c52ad782',
    '45f3bbc500e64079d110762972d0bdff9239eb19f23ce5d093c4dd6b1557d059',
  ],
  [
    '7b74b418a352d67108173c20c1b16b4b726bad8606be65711ff924dbf9a40670',
    '37bfd2508fbbac943f3b3f968cec5b7960eb59f35c32943d76c87f50c62da65b',
  ],
  [
    'd158be41db87d7055fa9548fe9c0e3cb685983fedb4f2d648d7a25c046d72d9d',
    'b3067b9d29fd2bb38bd3826a2e0fdff168e6b9a875b7d1bd5aa7c10f7772d0a4',
  ],
  ['1e9cc37678c0112d7a394909256c2a5998a6e57e2b0d82209900e1456e51b7eb'],
  ['b988b5837c24ad1987f31266e0246b0fdaaf7948714cfa2a9f7757c52977ff14'],
  [
    'edd0dfd02b346db0a9a76e3df741276b46947be8f4ca23917e4d8c6a037ec3b7',
    '7aa3849f5a707f3527501a0ed1b3d6d35427f90a9e163fbb1bc9092ed9a389b0',
  ],
  [
    'b78f00319bd91f39fcab8d53fc4d9a669c3667707028fd663223faf47c1ab195',
    '59cab3ea8a2e43de0eebd0eaab8eb9cb153444f020ac3fbdd8cb39075d2076b4',
  ],
]

export const PLANETS = LAYOUT.map((pos, i) => ({
  id: `planet-${i + 1}`,
  img: placeholder,
  ...pos,
  hashes: ANSWER_HASHES[i],
  hue: i * 45,
}))
