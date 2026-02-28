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

		// containers for ship graphics (player side)
		this.playerShipSprites = [];
	}

	editorCreate() {
		const background = this.add.image(512, 384, "background");
		background.alpha = 0.5;
		// UI panel on right side for tooltips and counters
		// panel origin will be at 800px horizontally (approx), top at 50px
		const panelX = 800;
		const panelY = 50;
		const panelWidth = 240;
		const panelHeight = 300;

		const panelBg = this.add.rectangle(panelX, panelY, panelWidth, panelHeight, 0x000000, 0.6)
			.setOrigin(0, 0);

		this.tooltipTexts = {};
		this.tooltipTexts.enemy = this.add.text(panelX + 10, panelY + 10, "Enemy (shoot)", {
			fontFamily: "Arial Black",
			fontSize: "18px",
			color: "#ffffff",
			wordWrap: { width: panelWidth - 20 }
		});
		this.tooltipTexts.player = this.add.text(panelX + 10, panelY + 50, "Player (place ships then AI shoots here)", {
			fontFamily: "Arial Black",
			fontSize: "16px",
			color: "#ffffff",
			wordWrap: { width: panelWidth - 20 }
		});
		this.tooltipTexts.enemyShipsLeft = this.add.text(panelX + 10, panelY + 90, "Enemy ships left: 5", {
			fontFamily: "Arial",
			fontSize: "20px",
			color: "#ffff00"
		});

		this.events.emit("scene-awake");
	}

	/* START-USER-CODE */

	// helper to render overlay on sunk enemy ship tiles
	_drawEnemyShipOverlay(shipTiles) {
		if (shipTiles.length === 0) return;
		let horiz = true;
		if (shipTiles.length > 1) {
			horiz = shipTiles[0].y === shipTiles[1].y;
		}
		const start = shipTiles[0];
		const px = GRID_X + start.x * CELL_SIZE;
		const py = ENEMY_GRID_Y + start.y * CELL_SIZE;
		const length = shipTiles.length;
		const width = horiz ? CELL_SIZE * length - 2 : CELL_SIZE - 2;
		const height = horiz ? CELL_SIZE - 2 : CELL_SIZE * length - 2;
		this.add.rectangle(px, py, width, height, 0xff0000)
			.setOrigin(0, 0)
			.setAlpha(0.4);
	}

	updateEnemyShipsLeft() {
		const remaining = this.enemyBoard.ships.filter(s => !s.sunk).length;
		if (this.tooltipTexts && this.tooltipTexts.enemyShipsLeft) {
			this.tooltipTexts.enemyShipsLeft.setText(`Enemy ships left: ${remaining}`);
		}
	}

	revealEnemyShip(shipTiles) {
		// draw overlay only on the sunk ship's tiles for immediate feedback
		this._drawEnemyShipOverlay(shipTiles);
	}

	drawPlayerShip(startX, startY, length, horizontal) {
		// convert grid coords to pixel coords for player's grid
		const px = GRID_X + startX * CELL_SIZE;
		const py = PLAYER_GRID_Y + startY * CELL_SIZE;
		const width = horizontal ? CELL_SIZE * length - 2 : CELL_SIZE - 2;
		const height = horizontal ? CELL_SIZE - 2 : CELL_SIZE * length - 2;
		const rect = this.add.rectangle(px, py, width, height, 0x0044ff)
			.setOrigin(0, 0)
			.setDepth(-1); // draw behind cell outlines
		this.playerShipSprites.push(rect);
	}

	revealEnemyShips() {
		// show where the AI placed ships after game over for debugging/feedback
		for (const ship of this.enemyBoard.ships) {
			this._drawEnemyShipOverlay(ship.tiles);
		}
	}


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
		// Paint all ship tiles blue on the PLAYER grid.  We still colour individual cells
		// for consistency with hit/miss markers but also draw a larger rectangle for each
		// ship so it looks more like an actual boat.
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

		// once the ship is placed in the model, draw a graphic for it
		this.drawPlayerShip(x, y, length, this.horizontal);

		this.fleetQueue.shift();
		this.paintPlayerShips();

		const placedCount = 5 - this.fleetQueue.length;
		console.log(`Placed ship length: ${length} (${placedCount}/5)`);

		if (this.fleetQueue.length === 0) {
			console.log("Fleet complete!");
			this.placementLabel.setText("Fleet complete! Shoot enemy (top grid).");
			this.tooltipTexts.player.setText(this.placementLabel.text);
		} else {
			this.placementLabel.setText(`Place ship: ${this.fleetQueue[0]} (${this.horizontal ? "horizontal" : "vertical"})`);
			this.tooltipTexts.player.setText(this.placementLabel.text);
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

			// immediately show the sunk ship
			this.revealEnemyShip(res.shipTiles);

			if (allShipsSunk(this.enemyBoard)) {
  this.winText.setText("YOU WIN");
  this.turn = "gameover";
  console.log("PLAYER WINS");
  this.revealEnemyShips();
  return;
}
		}

		// refresh counter after any shot
		this.updateEnemyShipsLeft();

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
  this.revealEnemyShips();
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

		// show initial enemy ship count
		this.updateEnemyShipsLeft();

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
		// we will mirror this message in the sidebar and hide the on-grid label
		this.tooltipTexts.player.setText(this.placementLabel.text);
		this.placementLabel.setVisible(false);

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
				this.tooltipTexts.player.setText(this.placementLabel.text);
			}
		});
	}

	

	/* END-USER-CODE */
}

/* END OF COMPILED CODE */

// You can write more code here