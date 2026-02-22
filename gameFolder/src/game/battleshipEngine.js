// src/game/battleshipEngine.js

export const CellShot = {
  UNKNOWN: 0,
  MISS: 1,
  HIT: 2
};

export function createBoard(size = 10) {
  const shipsGrid = Array.from({ length: size }, () => Array(size).fill(-1));
  const shotsGrid = Array.from({ length: size }, () => Array(size).fill(CellShot.UNKNOWN));
  return { size, shipsGrid, shotsGrid, ships: [] };
}

export function canPlaceShip(board, x, y, length, horizontal) {
  const { size, shipsGrid } = board;

  for (let i = 0; i < length; i++) {
    const cx = horizontal ? x + i : x;
    const cy = horizontal ? y : y + i;

    if (cx < 0 || cy < 0 || cx >= size || cy >= size) return false;
    if (shipsGrid[cy][cx] !== -1) return false;
  }

  return true;
}

export function placeShip(board, x, y, length, horizontal) {
  if (!canPlaceShip(board, x, y, length, horizontal)) return false;

  const shipId = board.ships.length;
  const tiles = [];

  for (let i = 0; i < length; i++) {
    const cx = horizontal ? x + i : x;
    const cy = horizontal ? y : y + i;

    board.shipsGrid[cy][cx] = shipId;
    tiles.push({ x: cx, y: cy, hit: false });
  }

  board.ships.push({ id: shipId, length, tiles, hits: 0, sunk: false });
  return true;
}

export function fire(board, x, y) {
  const { shotsGrid, shipsGrid, ships } = board;

  if (x < 0 || y < 0 || x >= board.size || y >= board.size) {
    return { ok: false, reason: "out-of-bounds" };
  }

  if (shotsGrid[y][x] !== CellShot.UNKNOWN) {
    return { ok: false, reason: "already-shot" };
  }

  const shipId = shipsGrid[y][x];

  if (shipId === -1) {
    shotsGrid[y][x] = CellShot.MISS;
    return { ok: true, result: "miss", x, y };
  }

  shotsGrid[y][x] = CellShot.HIT;

  const ship = ships[shipId];
  const tile = ship.tiles.find(t => t.x === x && t.y === y);

  if (tile && !tile.hit) {
    tile.hit = true;
    ship.hits++;
  }

  if (ship.hits === ship.length) {
    ship.sunk = true;
    return { ok: true, result: "sunk", shipId, x, y, shipTiles: ship.tiles };
  }

  return { ok: true, result: "hit", shipId, x, y };
}

export function allShipsSunk(board) {
  return board.ships.length > 0 && board.ships.every(s => s.sunk);
}