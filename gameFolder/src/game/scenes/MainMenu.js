/* START OF COMPILED CODE */
import { createBoard, placeShip, fire, allShipsSunk } from "../battleshipEngine";

/* START-USER-IMPORTS */
import { EventBus } from '../EventBus';
/* END-USER-IMPORTS */

export default class MainMenu extends Phaser.Scene {

	constructor() {
		super("MainMenu");

		/* START-USER-CTR-CODE */
		// Write your code here.
		/* END-USER-CTR-CODE */
	}

	/** @returns {void} */
	editorCreate() {

		// background
		this.add.image(512, 384, "background");

		// logo
		const logo = this.add.image(513, 384, "logo");

		// text
		const text = this.add.text(512, 460, "", {});
		text.setOrigin(0.5, 0.5);
		text.text = "Main Menu";
		text.setStyle({ "align": "center", "color": "#ffffff", "fontFamily": "Arial Black", "fontSize": "38px", "stroke": "#000000", "strokeThickness": 8 });

		// Start Game
const startButton = this.add.sprite(503, 521, "star");
this.startButton = startButton;
		this.logo = logo;
        

		this.events.emit("scene-awake");

        // this.input.once('pointerdown', () => {

        //        this.scene.start('Game')

        // })
    
	}

	/** @type {Phaser.GameObjects.Image} */
	logo;
    /** @type {Phaser.GameObjects.Sprite} */
startButton;

	/* START-USER-CODE */

	// Write your code here
    create ()
    {

        this.editorCreate();

        const b = createBoard(10);

// Place a length-3 ship horizontally at (2,2)
console.log("placeShip:", placeShip(b, 2, 2, 3, true)); // should print true

// Shoot: miss at (0,0)
console.log("shot1:", fire(b, 0, 0)); // { ok:true, result:"miss" }

// Shoot: hit at (2,2)
console.log("shot2:", fire(b, 2, 2)); // { ok:true, result:"hit" }

// Shoot: hit at (3,2)
console.log("shot3:", fire(b, 3, 2)); // hit

// Shoot: sunk at (4,2)
console.log("shot4:", fire(b, 4, 2)); // { ok:true, result:"sunk", shipId:0, ... }

console.log("allShipsSunk:", allShipsSunk(b)); // should be true

        
        EventBus.emit('current-scene-ready', this);

        this.startButton.setInteractive({ useHandCursor: true });

this.startButton.on("pointerdown", () => {
  this.changeScene();
});

this.startButton.on("pointerover", () => {
    this.startButton.setScale(1.1);
  });

  this.startButton.on("pointerout", () => {
    this.startButton.setScale(1);
  });
        //  this.input.once('pointerdown', () => {

        //        this.scene.start('Game')

        // })
    }


    changeScene ()
    {
        if (this.logoTween)
        {
            this.logoTween.stop();
            this.logoTween = null;
        }

        this.scene.start('Game');
    }


    moveLogo (reactCallback)
    {
        if (this.logoTween)
        {
            if (this.logoTween.isPlaying())
            {
                this.logoTween.pause();
            }
            else
            {
                this.logoTween.play();
            }
        }
        else
        {
            this.logoTween = this.tweens.add({
                targets: this.logo,
                x: { value: 750, duration: 3000, ease: 'Back.easeInOut' },
                y: { value: 80, duration: 1500, ease: 'Sine.easeOut' },
                yoyo: true,
                repeat: -1,
                onUpdate: () => {
                    if (reactCallback)
                    {
                        reactCallback({
                            x: Math.floor(this.logo.x),
                            y: Math.floor(this.logo.y)
                        });
                    }
                }
            });
        }
    }

        /* END-USER-CODE */
}

/* END OF COMPILED CODE */

// You can write more code here
