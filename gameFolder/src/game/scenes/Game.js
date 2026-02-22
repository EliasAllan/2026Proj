/* START OF COMPILED CODE */

/* START-USER-IMPORTS */
import { EventBus } from '../EventBus';
import { createBoard, placeShip, fire } from "../battleshipEngine";
import { allShipsSunk } from "../battleshipEngine";
/* END-USER-IMPORTS */

const GRID_SIZE = 10;
const CELL_SIZE = 35;

const GRID_X = 300;
const ENEMY_GRID_Y = 25;
const PLAYER_GRID_Y = 405;

// AI helper: pick any unknown cell
function randomUnknownShot(board) {
	const { size, shotsGrid } = board;
	while (true) {
		const x = Math.floor(Math.random() * size);
		const y = Math.floor(Math.random() * size);
		if (shotsGrid[y][x] === 0) return { x, y }; // UNKNOWN = 0
	}
}

export default class Game extends Phaser.Scene {

	constructor() {
		super("Game");
	}

	editorCreate() {
		const background = this.add.image(512, 384, "background");
		background.alpha = 0.5;

		this.add.text(512, 30, "Enemy (shoot)", {
			fontFamily: "Arial Black",
			fontSize: "24px",
			color: "#ffffff",
			stroke: "#000000",
			strokeThickness: 6
		}).setOrigin(0.5);

		this.add.text(512, 470, "Player (place ships then AI shoots here)", {
			fontFamily: "Arial Black",
			fontSize: "20px",
			color: "#ffffff",
			stroke: "#000000",
			strokeThickness: 6
		}).setOrigin(0.5);

		this.events.emit("scene-awake");
	}

	/* START-USER-CODE */

	buildGrid(startX, startY, clickHandler) {
		const grid = [];

		for (let y = 0; y < GRID_SIZE; y++) {
			grid[y] = [];

			for (let x = 0; x < GRID_SIZE; x++) {
				const px = startX + x * CELL_SIZE;
				const py = startY + y * CELL_SIZE;

				const cell = this.add.rectangle(px, py, CELL_SIZE - 2, CELL_SIZE - 2)
					.setOrigin(0, 0)
					.setStrokeStyle(1, 0xffffff);

				cell.setInteractive();
				cell.gridX = x;
				cell.gridY = y;

				const marker = this.add.text(px + CELL_SIZE / 2, py + CELL_SIZE / 2, "", {
					fontFamily: "Arial",
					fontSize: "20px",
					color: "#ffffff"
				}).setOrigin(0.5);

				cell.marker = marker;

				if (clickHandler) {
					cell.on("pointerdown", () => clickHandler(x, y, cell));
				}

				grid[y][x] = cell;
			}
		}

		return grid;
	}

	paintPlayerShips() {
		// Paint all ship tiles blue on the PLAYER grid
		for (let y = 0; y < GRID_SIZE; y++) {
			for (let x = 0; x < GRID_SIZE; x++) {
				if (this.playerBoard.shipsGrid[y][x] !== -1) {
					this.playerGrid[y][x].setFillStyle(0x0044ff);
				}
			}
		}
	}

	playerPlaceShip(x, y) {
		if (this.fleetQueue.length === 0) return;

		const length = this.fleetQueue[0];
		const ok = placeShip(this.playerBoard, x, y, length, this.horizontal);

		if (!ok) {
			console.log("invalid placement");
			return;
		}

		this.fleetQueue.shift();
		this.paintPlayerShips();

		const placedCount = 5 - this.fleetQueue.length;
		console.log(`Placed ship length: ${length} (${placedCount}/5)`);

		if (this.fleetQueue.length === 0) {
			console.log("Fleet complete!");
			this.placementLabel.setText("Fleet complete! Shoot enemy (top grid).");
		} else {
			this.placementLabel.setText(`Place ship: ${this.fleetQueue[0]} (${this.horizontal ? "horizontal" : "vertical"})`);
		}
	}

	playerShootEnemy(x, y, cell) {
		// Only allow shooting after placement is done
		if (this.fleetQueue.length > 0) return;
		if (this.turn !== "player") return;

		const res = fire(this.enemyBoard, x, y);
		if (!res.ok) return;

		if (res.result === "miss") cell.marker.setText("O");
		if (res.result === "hit") cell.marker.setText("X");

		if (res.result === "sunk") {
			for (const t of res.shipTiles) {
				this.enemyGrid[t.y][t.x].marker.setText("X");
			}

			if (allShipsSunk(this.enemyBoard)) {
  this.winText.setText("YOU WIN");
  this.turn = "gameover";
  console.log("PLAYER WINS");
  return;
}
		}

		console.log("PLAYER shot:", res.result, x, y);

		
		// AI response
		this.turn = "ai";

		const aiPick = randomUnknownShot(this.aiTargetBoard);

		// mark AI tracking board so it won't repeat
		fire(this.aiTargetBoard, aiPick.x, aiPick.y);

		// resolve vs actual player ships
		const aiRes = fire(this.playerBoard, aiPick.x, aiPick.y);

		const aiCell = this.playerGrid[aiPick.y][aiPick.x];

		if (aiRes.result === "miss") aiCell.marker.setText("O").setColor("#ff4444");
		if (aiRes.result === "hit" || aiRes.result === "sunk") aiCell.marker.setText("X").setColor("#ff4444");
		if (allShipsSunk(this.playerBoard)) {
  this.winText.setText("YOU LOSE");
  this.turn = "gameover";
  console.log("AI WINS");
}
		console.log("AI shot:", aiRes.result, aiPick.x, aiPick.y);

		this.turn = "player";

		
	}

	create() {
		this.editorCreate();
		EventBus.emit('current-scene-ready', this);

		// State
		this.turn = "player";
		this.horizontal = true;

		// Boards
		this.enemyBoard = createBoard(GRID_SIZE);
		this.playerBoard = createBoard(GRID_SIZE);

		// AI tracking (prevents repeat shots)
		this.aiTargetBoard = createBoard(GRID_SIZE);

		// Enemy test ship(s)
		const fleet = [5,4,3,3,2];

for (const len of fleet) {
  let placed = false;
  while (!placed) {
    const x = Phaser.Math.Between(0, GRID_SIZE - 1);
    const y = Phaser.Math.Between(0, GRID_SIZE - 1);
    const horiz = Phaser.Math.Between(0,1) === 1;
    placed = placeShip(this.enemyBoard, x, y, len, horiz);
  }
}
console.log("Enemy fleet placed");

this.winText = this.add.text(512, 384, "", {
  fontFamily: "Arial Black",
  fontSize: "48px",
  color: "#ffff00",
  stroke: "#000",
  strokeThickness: 8
}).setOrigin(0.5);

		// Fleet placement
		this.fleetQueue = [5, 4, 3, 3, 2];

		// UI label
		this.placementLabel = this.add.text(512, 500, `Place ship: ${this.fleetQueue[0]} (horizontal) | R to rotate`, {
			fontFamily: "Arial Black",
			fontSize: "18px",
			color: "#ffffff",
			stroke: "#000000",
			strokeThickness: 6
		}).setOrigin(0.5);

		// Build grids (IMPORTANT: create these BEFORE you reference them)
		this.enemyGrid = this.buildGrid(GRID_X, ENEMY_GRID_Y, (x, y, cell) => {
			this.playerShootEnemy(x, y, cell);
		});

		this.playerGrid = this.buildGrid(GRID_X, PLAYER_GRID_Y, (x, y) => {
			this.playerPlaceShip(x, y);
		});

		// Rotate with R
		this.input.keyboard.on("keydown-R", () => {
			this.horizontal = !this.horizontal;
			const dir = this.horizontal ? "horizontal" : "vertical";
			console.log("Rotate:", dir);

			if (this.fleetQueue.length > 0) {
				this.placementLabel.setText(`Place ship: ${this.fleetQueue[0]} (${dir}) | R to rotate`);
			}
		});
	}

	

	/* END-USER-CODE */
}

/* END OF COMPILED CODE */

// You can write more code here