#!/usr/bin/env ts-node
/// <reference types="node" />

import readline = require('readline');

// Kartentypen und Farben
enum Suit {
    HEARTS = '♥',
    DIAMONDS = '♦',
    CLUBS = '♣',
    SPADES = '♠'
}

enum Rank {
    ACE = 'A',
    TWO = '2',
    THREE = '3',
    FOUR = '4',
    FIVE = '5',
    SIX = '6',
    SEVEN = '7',
    EIGHT = '8',
    NINE = '9',
    TEN = '10',
    JACK = 'J',
    QUEEN = 'Q',
    KING = 'K'
}

// Kartenwerte
const CARD_VALUES: { [key in Rank]: number | number[] } = {
    [Rank.ACE]: [1, 11],
    [Rank.TWO]: 2,
    [Rank.THREE]: 3,
    [Rank.FOUR]: 4,
    [Rank.FIVE]: 5,
    [Rank.SIX]: 6,
    [Rank.SEVEN]: 7,
    [Rank.EIGHT]: 8,
    [Rank.NINE]: 9,
    [Rank.TEN]: 10,
    [Rank.JACK]: 10,
    [Rank.QUEEN]: 10,
    [Rank.KING]: 10
};

// Karte
class Card {
    constructor(public suit: Suit, public rank: Rank) { }

    toString(): string {
        return `${this.rank}${this.suit}`;
    }

    getValue(): number | number[] {
        return CARD_VALUES[this.rank];
    }
}

// Deck
class Deck {
    private cards: Card[] = [];

    constructor(numDecks: number = 1) {
        this.reset(numDecks);
    }

    reset(numDecks: number = 1): void {
        this.cards = [];
        for (let i = 0; i < numDecks; i++) {
            for (const suit of Object.values(Suit)) {
                for (const rank of Object.values(Rank)) {
                    this.cards.push(new Card(suit as Suit, rank as Rank));
                }
            }
        }
        this.shuffle();
    }

    shuffle(): void {
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = this.cards[i];
            this.cards[i] = this.cards[j]!;
            this.cards[j] = temp!;
        }
    }

    draw(): Card | undefined {
        const card = this.cards.pop();
        return card;
    }

    cardsRemaining(): number {
        return this.cards.length;
    }
}

// Hand
class Hand {
    private cards: Card[] = [];

    addCard(card: Card): void {
        this.cards.push(card);
    }

    getCards(): Card[] {
        return [...this.cards];
    }

    getValue(): number {
        let total = 0;
        let aces = 0;

        for (const card of this.cards) {
            const value = card.getValue();
            if (Array.isArray(value)) {
                aces++;
                total += 11; // Zuerst als 11 zählen
            } else {
                total += value;
            }
        }

        // Asse von 11 auf 1 reduzieren, wenn nötig
        while (total > 21 && aces > 0) {
            total -= 10;
            aces--;
        }

        return total;
    }

    isBusted(): boolean {
        return this.getValue() > 21;
    }

    isBlackjack(): boolean {
        return this.cards.length === 2 && this.getValue() === 21;
    }

    clear(): void {
        this.cards = [];
    }

    toString(hideFirst: boolean = false): string {
        if (hideFirst && this.cards.length > 0) {
            return `[??] ${this.cards.slice(1).map(c => c.toString()).join(' ')}`;
        }
        return this.cards.map(c => c.toString()).join(' ');
    }
}

// Spieler
class Player {
    constructor(public name: string, public chips: number = 1000) { }

    canBet(amount: number): boolean {
        return this.chips >= amount;
    }

    placeBet(amount: number): boolean {
        if (this.canBet(amount)) {
            this.chips -= amount;
            return true;
        }
        return false;
    }

    winBet(amount: number): void {
        this.chips += amount;
    }
}

// Blackjack Spiel
class BlackjackGame {
    private deck: Deck;
    private player: Player;
    private playerHand: Hand;
    private dealerHand: Hand;
    private currentBet: number = 0;
    private rl: readline.Interface;

    constructor(playerName: string = 'Spieler', startingChips: number = 1000) {
        this.deck = new Deck(6); // 6 Decks
        this.player = new Player(playerName, startingChips);
        this.playerHand = new Hand();
        this.dealerHand = new Hand();
        this.rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
    }

    private clearScreen(): void {
        console.clear();
    }

    private displayHeader(): void {
        console.log('\n╔════════════════════════════════════════╗');
        console.log('║         🎰 BLACKJACK 🎰               ║');
        console.log('╚════════════════════════════════════════╝\n');
    }

    private displayTable(hideDealerCard: boolean = true): void {
        this.clearScreen();
        this.displayHeader();

        console.log(`💰 ${this.player.name}'s Chips: ${this.player.chips}`);
        if (this.currentBet > 0) {
            console.log(`🎲 Aktueller Einsatz: ${this.currentBet}\n`);
        }

        console.log('─────────────────────────────────────────');
        console.log(`\n🎩 Dealer: ${this.dealerHand.toString(hideDealerCard)}`);
        if (!hideDealerCard) {
            console.log(`   Wert: ${this.dealerHand.getValue()}`);
        }

        console.log(`\n👤 ${this.player.name}: ${this.playerHand.toString()}`);
        console.log(`   Wert: ${this.playerHand.getValue()}`);
        console.log('\n─────────────────────────────────────────\n');
    }

    private async question(prompt: string): Promise<string> {
        return new Promise((resolve) => {
            this.rl.question(prompt, (answer: string) => {
                resolve(answer.trim().toLowerCase());
            });
        });
    }

    private async getBet(): Promise<number> {
        while (true) {
            const answer = await this.question(
                `Wie viel möchtest du setzen? (1-${this.player.chips}, oder 'q' zum Beenden): `
            );

            if (answer === 'q' || answer === 'quit') {
                return -1;
            }

            const bet = parseInt(answer);
            if (isNaN(bet)) {
                console.log('❌ Bitte gib eine gültige Zahl ein.');
                continue;
            }

            if (bet < 1) {
                console.log('❌ Mindesteinsatz ist 1 Chip.');
                continue;
            }

            if (bet > this.player.chips) {
                console.log(`❌ Du hast nur ${this.player.chips} Chips.`);
                continue;
            }

            return bet;
        }
    }

    private dealInitialCards(): void {
        this.playerHand.clear();
        this.dealerHand.clear();

        // 2 Karten an Spieler und Dealer
        const card1 = this.deck.draw();
        const card2 = this.deck.draw();
        const card3 = this.deck.draw();
        const card4 = this.deck.draw();

        if (card1 && card2 && card3 && card4) {
            this.playerHand.addCard(card1);
            this.dealerHand.addCard(card2);
            this.playerHand.addCard(card3);
            this.dealerHand.addCard(card4);
        }
    }

    private async playerTurn(): Promise<boolean> {
        while (true) {
            this.displayTable(true);

            if (this.playerHand.isBusted()) {
                console.log('💥 BUST! Du hast überzogen!');
                return false;
            }

            if (this.playerHand.isBlackjack()) {
                console.log('🎉 BLACKJACK!');
                return true;
            }

            const action = await this.question('Was möchtest du tun? (h)it / (s)tand: ');

            if (action === 'h' || action === 'hit') {
                const card = this.deck.draw();
                if (card) {
                    this.playerHand.addCard(card);
                }
            } else if (action === 's' || action === 'stand') {
                return true;
            } else {
                console.log('❌ Ungültige Eingabe. Bitte "h" oder "s" eingeben.');
            }
        }
    }

    private dealerTurn(): void {
        // Dealer muss bei 16 oder weniger ziehen, bei 17+ stehen bleiben
        while (this.dealerHand.getValue() < 17) {
            this.dealerHand.addCard(this.deck.draw()!);
        }
    }

    private determineWinner(): void {
        this.displayTable(false);

        const playerValue = this.playerHand.getValue();
        const dealerValue = this.dealerHand.getValue();
        const playerBlackjack = this.playerHand.isBlackjack();
        const dealerBlackjack = this.dealerHand.isBlackjack();

        if (this.playerHand.isBusted()) {
            console.log('💔 Du hast verloren! (Bust)');
            // Einsatz ist bereits verloren
        } else if (this.dealerHand.isBusted()) {
            console.log('🎊 Du gewinnst! Dealer ist Bust!');
            this.player.winBet(this.currentBet * 2);
        } else if (playerBlackjack && !dealerBlackjack) {
            console.log('🌟 BLACKJACK! Du gewinnst 3:2!');
            this.player.winBet(this.currentBet + Math.floor(this.currentBet * 2.5));
        } else if (dealerBlackjack && !playerBlackjack) {
            console.log('💔 Dealer hat Blackjack. Du verlierst!');
        } else if (playerValue > dealerValue) {
            console.log('🎊 Du gewinnst!');
            this.player.winBet(this.currentBet * 2);
        } else if (playerValue < dealerValue) {
            console.log('💔 Dealer gewinnt!');
        } else {
            console.log('🤝 Unentschieden! (Push)');
            this.player.winBet(this.currentBet); // Einsatz zurück
        }

        console.log(`\n💰 Chips: ${this.player.chips}\n`);
    }

    async playRound(): Promise<boolean> {
        // Deck neu mischen bei weniger als 20% Karten
        if (this.deck.cardsRemaining() < 52) {
            console.log('🔄 Deck wird neu gemischt...\n');
            this.deck.reset(6);
        }

        const bet = await this.getBet();
        if (bet === -1) {
            return false; // Spiel beenden
        }

        this.currentBet = bet;
        this.player.placeBet(bet);

        this.dealInitialCards();

        // Spieler-Zug
        const playerContinues = await this.playerTurn();

        if (!playerContinues || this.playerHand.isBusted()) {
            this.displayTable(false);
            if (this.playerHand.isBusted()) {
                console.log('💔 Du hast verloren! (Bust)');
                console.log(`\n💰 Chips: ${this.player.chips}\n`);
            }
        } else {
            // Dealer-Zug
            this.dealerTurn();
            this.determineWinner();
        }

        if (this.player.chips <= 0) {
            console.log('😢 Du hast keine Chips mehr! Game Over!');
            return false;
        }

        const playAgain = await this.question('Noch eine Runde? (j/n): ');
        return playAgain === 'j' || playAgain === 'ja' || playAgain === 'y' || playAgain === 'yes';
    }

    async start(): Promise<void> {
        this.clearScreen();
        this.displayHeader();

        console.log('Willkommen beim Blackjack!\n');
        console.log('Regeln:');
        console.log('- Ziel: Komme näher an 21 als der Dealer, ohne zu überziehen');
        console.log('- Bildkarten zählen 10, Ass zählt 1 oder 11');
        console.log('- Dealer muss bei 17+ stehen bleiben\n');

        await this.question('Drücke Enter zum Starten...');

        let continueGame = true;
        while (continueGame) {
            continueGame = await this.playRound();
        }

        console.log('\n🎰 Danke fürs Spielen! 🎰');
        console.log(`\nEndstand: ${this.player.chips} Chips\n`);

        this.rl.close();
    }
}

// Spiel starten
const game = new BlackjackGame('Spieler', 1000);
game.start();