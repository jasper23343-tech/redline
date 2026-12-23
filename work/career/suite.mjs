import * as T from "three";
import fs from "node:fs";
import assert from "node:assert/strict";
// src/career/state.ts
const classes = [
	"Karting",
	"F4",
	"F3",
	"F2",
	"F1"
];
const objectives = [
	"Finish without contact or penalties",
	"Outfinish your teammate without a penalty",
	"Gain two places or finish on the podium",
	"Finish in the top five without a penalty",
	"Win and set the fastest race lap"
];
function challenge(c) {
	let streak = 0;
	for (let i = c.history.length - 1; i >= 0; i--) {
		const race = c.history[i];
		if (race.season !== c.season || !race.bonus) break;
		streak++;
	}
	return {
		goal: objectives[c.tier],
		streak,
		bonus: [
			120,
			200,
			300,
			400,
			750
		][c.tier] + 50 * Math.min(3, streak)
	};
}
const calendars = [
	[
		"k1",
		"k2",
		"k3",
		"k4"
	],
	[
		"it-1914",
		"de-1932",
		"it-1953",
		"at-1969",
		"it-1922"
	],
	[
		"bh-2002",
		"it-1953",
		"es-1991",
		"at-1969",
		"gb-1948",
		"hu-1986",
		"be-1925",
		"it-1922"
	],
	[
		"au-1953",
		"bh-2002",
		"es-1991",
		"at-1969",
		"gb-1948",
		"hu-1986",
		"be-1925",
		"nl-1948",
		"it-1922",
		"ae-2009"
	],
	[
		"au-1953",
		"cn-2004",
		"bh-2002",
		"us-2022",
		"it-1953",
		"mc-1929",
		"es-1991",
		"ca-1978",
		"at-1969",
		"gb-1948",
		"be-1925",
		"hu-1986",
		"nl-1948",
		"it-1922",
		"az-2016",
		"sg-2008",
		"us-2012",
		"mx-1962",
		"br-1940",
		"qa-2004",
		"ae-2009"
	]
];
const teams = [
	"Harbour",
	"Veloce",
	"Nordwerk",
	"Ember",
	"Lynx",
	"Vertex",
	"Orchid",
	"Glacier",
	"Emerald",
	"Solstice"
];
const levels = [
	"Rookie",
	"Club",
	"Pro",
	"Elite"
];
const goals = [
	5,
	4,
	3,
	2,
	1
];
const clamp = (x, a = 0, b = 100) => Math.min(b, Math.max(a, x));
const points = [
	25,
	18,
	15,
	12,
	10,
	8,
	6,
	4,
	2,
	1
];
const zeros = () => Array(20).fill(0);
function start(name, nation, team, level) {
	return {
		name,
		nation,
		team,
		tier: 0,
		season: 1,
		round: 0,
		level,
		assist: true,
		xp: 0,
		cash: 1200,
		rep: 30,
		trust: 60,
		bond: 50,
		wear: 0,
		licence: 0,
		drop: 0,
		stats: zeros(),
		wins: zeros(),
		podiums: zeros(),
		best: zeros(),
		parts: [
			0,
			0,
			0,
			0
		],
		history: [],
		champions: [],
		decision: -1,
		grid: 0,
		active: false,
		champion: false,
		seed: Math.floor(Math.random() * 1e6),
		tyre: 0,
		brief: "",
		archive: []
	};
}
const count = (c) => [
	8,
	10,
	14,
	18,
	20
][c.tier];
const me = (c) => c.team * 2;
const venue = (c) => calendars[c.tier][c.round];
const laps = (c) => [
	4,
	3,
	4,
	5,
	7
][c.tier];
const gridList = (c) => Array.from({ length: count(c) }, (_, i) => i);
const order = (c) => gridList(c).sort((a, b) => c.stats[b] - c.stats[a] || c.wins[b] - c.wins[a] || c.podiums[b] - c.podiums[a] || (c.best[a] || 99) - (c.best[b] || 99) || a - b);
const place = (c) => order(c).indexOf(me(c)) + 1;
const seasonEnd = (c) => c.round === calendars[c.tier].length;
const promoted = (c) => seasonEnd(c) && place(c) <= goals[c.tier] && c.trust >= 30 && c.licence < 10 && c.stats[me(c)] > 0;
const nextTier = (c) => Math.min(4, c.tier + Number(promoted(c)));
const target = (i) => [
	6,
	4,
	3,
	5,
	4,
	3,
	7,
	5,
	2,
	2
][i];
const power = (i) => [
	0,
	.014,
	.023,
	.006,
	.015,
	.025,
	-.008,
	.009,
	.032,
	.036
][i];
const pay = (i) => [
	850,
	650,
	480,
	760,
	580,
	440,
	1100,
	700,
	420,
	380
][i];
const repairCost = (c) => Math.ceil(c.wear * (10 + c.tier * 4));
function noise(c, i) {
	const n = Math.sin(c.seed * .815 + c.season * 151 + c.round * 51 + i * 72.14) * 41993;
	return n - Math.floor(n);
}
const rain = (c) => ![
	"bh-2002",
	"qa-2004",
	"ae-2009",
	"k1"
].includes(venue(c)) && noise(c, 71) < .21;
const incidents = [
	[
		"Your engineer wants a long run instead of a sponsor shoot.",
		"Run the test · +8 trust, −250 cr",
		"Meet sponsors · +450 cr, −4 trust"
	],
	[
		"Your teammate wants your telemetry before qualifying.",
		"Share data · +10 bond, faster teammate",
		"Keep it private · −6 bond, faster setup"
	],
	[
		"A reporter asks whose fault the last setup issue was.",
		"Back the crew · +7 trust",
		"Demand changes · +5 reputation, −6 trust"
	],
	[
		"The team wants a clean finish. A sponsor wants a podium.",
		"Promise a clean race · trust at stake",
		"Chase a podium · 900 cr bonus or −3 reputation"
	],
	[
		"Your teammate has a new wing to try.",
		"Give them first use · +9 bond",
		"Take it · quicker car, −8 bond"
	],
	[
		"A partner offers to pay for a simulator day.",
		"Train with the team · +110 XP, +3 trust",
		"Bank the appearance fee · +500 cr"
	],
	[
		"The mechanics found a wear issue overnight.",
		"Pay for a service · −350 cr, −25 wear",
		"Manage it · +3 trust, less power"
	],
	[
		"The press wants a prediction.",
		"Promise to beat your teammate · ±6 reputation",
		"Stay quiet · +4 bond"
	]
];
const eventId = (c) => (c.history.length + 2 * c.tier) % incidents.length;
function decide(c, pick) {
	if (c.decision !== -1 || seasonEnd(c)) return;
	const id = eventId(c);
	if (!pick && (id === 0 && c.cash < 250 || id === 6 && c.cash < 350)) return;
	c.decision = pick;
	c.brief = incidents[id][pick + 1];
	switch (id) {
		case 0:
			c.trust += pick ? -4 : 8;
			c.cash += pick ? 450 : -250;
			break;
		case 1:
			c.bond += pick ? -6 : 10;
			break;
		case 2:
			c.trust += pick ? -6 : 7;
			if (pick) c.rep += 5;
			break;
		case 4:
			c.bond += pick ? -8 : 9;
			break;
		case 5:
			if (pick) c.cash += 500;
			else {
				c.xp += 110;
				c.trust += 3;
			}
			break;
		case 6:
			if (!pick) {
				c.wear = Math.max(0, c.wear - 25);
				c.cash -= 350;
			} else c.trust += 3;
			break;
		case 7: if (pick) c.bond += 4;
	}
	c.trust = clamp(c.trust);
	c.bond = clamp(c.bond);
	c.rep = clamp(c.rep);
}
function offers(c) {
	const teamCount = [
		4,
		5,
		7,
		9,
		10
	][nextTier(c)];
	return teams.slice(0, teamCount).map((_, i) => i).filter((i) => i === 0 || i === 3 || i === 6 || c.rep + .28 * c.trust + .14 * c.bond + (i === c.team ? 10 : 0) - 2 * c.licence >= [
		0,
		47,
		64,
		0,
		57,
		76,
		0,
		50,
		86,
		98
	][i]);
}
function contract(c, team) {
	if (!seasonEnd(c) || c.champion || !offers(c).includes(team)) return;
	const tier = nextTier(c);
	if (tier !== c.tier) {
		c.parts = [
			0,
			0,
			0,
			0
		];
		c.wear = 0;
		c.cash += 1800;
	}
	if (team !== c.team || tier !== c.tier) {
		c.trust = clamp(44 + c.rep * .22);
		c.bond = 48;
	} else c.trust = clamp(c.trust + 12);
	c.team = team;
	c.tier = tier;
	c.season++;
	c.round = 0;
	c.stats = zeros();
	c.wins = zeros();
	c.podiums = zeros();
	c.best = zeros();
	c.tyre = rain(c) ? 2 : 0;
}
function classify(c, rows, hits, damage) {
	if (!c.active || seasonEnd(c) || c.champion) return;
	const player = me(c), r = rows.find((a) => a.id === player);
	const p = rows.indexOf(r) + 1, mate = rows.findIndex((a) => a.id === player + 1) + 1;
	const good = !r.dnf && p <= target(c.team), clean = !hits && !r.penalty && !r.dnf;
	const score = r.dnf ? 0 : points[p - 1] || 0;
	const oldTrust = c.trust, oldCash = c.cash;
	const notes = [];
	const objective = challenge(c);
	const bonus = !r.dnf && [
		clean,
		p < mate && !r.penalty,
		c.grid - p >= 2 || p <= 3,
		p <= 5 && !r.penalty,
		p === 1 && r.best > 0 && rows.every((a) => !a.best || a.best >= r.best)
	][c.tier] ? objective.bonus : 0;
	c.cash += bonus;
	rows.forEach((row, j) => {
		if (row.dnf) return;
		c.stats[row.id] += points[j] || 0;
		if (!j) c.wins[row.id]++;
		if (j < 3) c.podiums[row.id]++;
		c.best[row.id] = Math.min(c.best[row.id] || 99, j + 1);
	});
	c.wear = clamp(c.wear + Math.ceil((damage * .6 + 3) * (1 - c.parts[3] * .12)));
	c.trust += (good ? 6 : -3) + (clean ? 3 : 0) - Math.min(9, hits * 2) - (r.dnf ? 7 : 0) - Math.floor(r.penalty / 5);
	c.bond += clean ? 3 : -2;
	c.rep += r.dnf ? -5 : (p <= 3 ? 6 : p <= mate ? 3 : -1) - Math.floor(r.penalty / 5);
	c.cash += Math.max(0, Math.round((pay(c.team) * (r.dnf ? .25 : 1) + score * 27 - hits * 80 - r.penalty * 15) * (1 + c.tier * .22)));
	c.xp += r.dnf ? 25 : 110 + score * 6 + (clean ? 65 : 0);
	if (eventId(c) === 3) {
		if (!c.decision) c.trust += clean ? 8 : -6;
		else if (p <= 3 && !r.dnf) c.cash += 900;
		else c.rep -= 3;
	}
	if (eventId(c) === 7 && !c.decision) c.rep += p < mate && !r.dnf ? 6 : -6;
	c.licence = clamp(c.licence + (clean ? -2 : Math.ceil(r.penalty / 5)), 0, 12);
	c.drop = c.licence >= 6 ? 3 : 0;
	if (c.licence >= 12) {
		c.drop = count(c) - 1;
		c.licence = 6;
		notes.push("Licence review · start next race at the back");
	} else if (c.drop) notes.push("Three-place grid penalty next round");
	c.trust = clamp(c.trust);
	c.bond = clamp(c.bond);
	c.rep = clamp(c.rep);
	notes.push(good ? "Team target met" : "Team target missed", clean ? "Clean race" : hits + " contacts");
	c.history.push({
		season: c.season,
		tier: c.tier,
		team: c.team,
		track: venue(c),
		grid: c.grid,
		place: p,
		points: score,
		hits,
		penalty: r.penalty,
		dnf: r.dnf,
		trust: c.trust - oldTrust,
		cash: c.cash - oldCash,
		results: rows,
		note: notes.join(" · "),
		bonus
	});
	c.round++;
	c.active = false;
	c.grid = 0;
	c.decision = -1;
	c.brief = "";
	c.tyre = rain(c) ? 2 : 0;
	if (seasonEnd(c)) {
		c.archive.push({
			year: c.season,
			tier: c.tier,
			team: c.team,
			place: place(c),
			points: c.stats[player]
		});
		if (place(c) === 1 && c.stats[player] > 0) {
			c.champions.push(classes[c.tier]);
			c.champion = c.tier === 4;
		}
	}
}
// src/career/sim.ts
const kart = {
	k1: {
		length: 890,
		points: [
			[0, 0],
			[90, 0],
			[126, 27],
			[116, 64],
			[55, 80],
			[32, 117],
			[-47, 120],
			[-95, 86],
			[-98, 50],
			[-70, 9]
		]
	},
	k2: {
		length: 1120,
		points: [
			[0, 0],
			[120, 0],
			[141, -24],
			[128, -65],
			[72, -75],
			[55, -43],
			[10, -38],
			[-7, -77],
			[-64, -86],
			[-93, -55],
			[-85, -15]
		]
	},
	k3: {
		length: 1230,
		points: [
			[0, 0],
			[110, 0],
			[150, 32],
			[125, 65],
			[76, 51],
			[34, 85],
			[85, 117],
			[69, 153],
			[-38, 147],
			[-104, 92],
			[-66, 45],
			[-103, 18],
			[-82, 0]
		]
	},
	k4: {
		length: 1340,
		points: [
			[0, 0],
			[136, 0],
			[162, 34],
			[104, 67],
			[66, 32],
			[20, 69],
			[53, 118],
			[11, 145],
			[-42, 116],
			[-18, 64],
			[-72, 42],
			[-105, 94],
			[-162, 92],
			[-160, 38],
			[-106, 0]
		]
	}
};
const wrap = (v, L) => (v % L + L) % L;
const pace = [
	31,
	66,
	78,
	89,
	98
];
const accel = [
	5.9,
	8.5,
	10.3,
	12.1,
	14.9
];
const brake = [
	10,
	14,
	18,
	22,
	29
];
var Road = class {
	path = [];
	yaw = [];
	curve = [];
	n;
	L;
	step;
	w;
	constructor(id, routes) {
		const data = kart[id] || routes[id];
		this.L = data.length;
		this.w = kart[id] ? 4.7 : 7.6;
		this.n = Math.round(this.L / (kart[id] ? 1.6 : 3));
		this.step = this.L / this.n;
		const pts = data.points.map(([x, z]) => new T.Vector3(x, 0, z)).filter((p, i, a) => !i || p.distanceTo(a[i - 1]) > .2);
		const spline = new T.CatmullRomCurve3(pts, true);
		spline.arcLengthDivisions = this.n * 3;
		const scale = this.L / spline.getLength();
		for (let i = 0; i < this.n; i++) this.path.push(spline.getPointAt(i / this.n).multiplyScalar(scale));
		for (let k = 0; k < 5; k++) this.path = this.path.map((p, i, a) => p.clone().multiplyScalar(.5).addScaledVector(a[wrap(i - 1, this.n)], .25).addScaledVector(a[(i + 1) % this.n], .25));
		for (let i = 0; i < this.n; i++) {
			const d = this.path[(i + 1) % this.n].clone().sub(this.path[wrap(i - 1, this.n)]);
			this.yaw.push(Math.atan2(d.z, d.x));
		}
		for (let i = 0; i < this.n; i++) {
			const d = this.yaw[(i + 2) % this.n] - this.yaw[wrap(i - 2, this.n)];
			this.curve.push(Math.atan2(Math.sin(d), Math.cos(d)) / (4 * this.step));
		}
	}
	index(s) {
		return Math.floor(wrap(s, this.L) / this.step) % this.n;
	}
	at(s, t = 0) {
		const i = this.index(s), j = (i + 1) % this.n, f = wrap(s, this.L) / this.step - i;
		const diff = this.yaw[j] - this.yaw[i], a = this.yaw[i] + Math.atan2(Math.sin(diff), Math.cos(diff)) * f;
		const p = this.path[i].clone().lerp(this.path[j], f);
		p.x -= Math.sin(a) * t;
		p.z += Math.cos(a) * t;
		return {
			p,
			a
		};
	}
};
var Heat = class {
	c;
	road;
	quali;
	k;
	wet;
	speed = [];
	field;
	you;
	target;
	clock = -4;
	finished = false;
	damage = 0;
	hits = 0;
	drs = false;
	flag = "";
	until = 0;
	lat = 0;
	heading = 0;
	yawRate = 0;
	steer = 0;
	warn = 0;
	off = 0;
	yellow = 0;
	compound;
	requested = -1;
	invalid = false;
	constructor(c, road, quali = false) {
		this.c = c;
		this.road = road;
		this.quali = quali;
		this.k = c.tier;
		this.wet = rain(c);
		this.compound = c.tyre;
		this.target = road.L * (quali ? 1 : laps(c));
		const k = this.k;
		this.speed = road.curve.map((v) => Math.min(pace[k], Math.sqrt([
			12,
			16,
			20,
			24,
			31
		][k] * (this.wet ? .79 : 1) / Math.max(1e-4, Math.abs(v)))));
		for (let i = road.n * 2 - 1; i >= 0; i--) {
			const j = i % road.n;
			this.speed[j] = Math.min(this.speed[j], Math.sqrt(this.speed[(j + 1) % road.n] ** 2 + 2 * brake[k] * .76 * road.step));
		}
		const ids = gridList(c).filter((i) => i !== me(c)).sort((a, b) => this.rating(b) - this.rating(a));
		ids.splice((c.grid || count(c)) - 1, 0, me(c));
		this.field = (quali ? [me(c)] : ids).map((id, j) => ({
			id,
			s: quali ? 0 : -3 - j * (k ? 6.7 : 3.6),
			t: quali ? 0 : (j % 2 ? 1 : -1) * (k ? 2.05 : 1.34),
			v: 0,
			time: 0,
			best: 0,
			last: 0,
			penalty: 0,
			dnf: false,
			done: false,
			life: 100,
			pit: 0,
			stops: 0,
			cool: 0,
			skill: [
				.77,
				.921,
				.982,
				1.018
			][c.level] * this.rating(id),
			lane: 0
		}));
		this.you = this.field.find((r) => r.id === me(c));
	}
	rating(i) {
		return .961 + power(i >> 1) + noise(this.c, i) * .035 + (i === me(this.c) + 1 && (eventId(this.c) === 1 || eventId(this.c) === 4) && this.c.decision === 0 ? .024 : 0);
	}
	get grip() {
		const wet = this.wet, tyre = this.compound;
		return (wet ? tyre === 2 ? 1 : .71 : [
			1.042,
			.99,
			.83
		][tyre]) * (1 - Math.max(0, 40 - this.you.life) * .006) * (1 + this.c.parts[1] * .015);
	}
	get motor() {
		const c = this.c, bonus = eventId(c);
		return 1 + power(c.team) + .012 * c.parts[0] + 3e-4 * (c.trust - 50) - c.wear * 9e-4 - this.damage * .002 + (c.decision === 1 && (bonus === 1 || bonus === 4) ? .021 : bonus === 6 && !c.decision ? 0 : bonus === 6 ? -.025 : 0);
	}
	recommended(s = this.you.s) {
		return Math.min(pace[this.k] * this.motor, this.speed[this.road.index(s)] * Math.min(1.04, this.grip) * .958);
	}
	notice(msg, sec = 3) {
		this.flag = msg;
		this.until = this.clock + sec;
	}
	penalty(n, msg) {
		if (this.quali) {
			this.invalid = true;
			this.notice("Lap invalid · " + msg);
			return;
		}
		this.you.penalty += n;
		this.notice(msg + "  +" + n + "s");
	}
	reset() {
		const a = this.you;
		if (this.clock < 0 || a.pit || a.done) return;
		a.t = 0;
		a.v = 0;
		a.pedal = 0;
		this.steer = this.yawRate = this.heading = this.lat = 0;
		this.penalty(5, "Recovery");
		a.cool = 2;
	}
	contact(severity) {
		const a = this.you;
		if (a.cool > 0) return;
		a.cool = 1.45;
		this.hits++;
		this.yellow = 4;
		this.damage = clamp(this.damage + Math.min(58, 7 + severity * 1.45) * (1 - this.c.parts[3] * .1));
		this.notice("Yellow flag · contact" + (a.penalty ? " · +" + a.penalty + "s total" : ""));
		if (this.damage >= 100) {
			a.dnf = true;
			a.done = true;
		}
	}
	position() {
		return 1 + this.field.filter((b) => b !== this.you && b.s > this.you.s && !b.dnf).length;
	}
	step(dt, input) {
		if (this.finished) return;
		this.clock += dt;
		if (this.clock < 0) return;
		this.yellow = Math.max(0, this.yellow - dt);
		this.drs = false;
		const a = this.you, k = this.k, rd = this.road, L = rd.L, carLen = k ? 4.95 : 2.05, w = k ? 2 : 1.4;
		for (const r of this.field) {
			if (r.done) continue;
			r.cool = Math.max(0, r.cool - dt);
			if (r.pit > 0) {
				r.pit = Math.max(0, r.pit - dt);
				if (!r.pit) {
					r.stops++;
					r.life = 100;
					if (r === a) {
						this.compound = this.requested;
						this.requested = -1;
						this.damage = Math.max(0, this.damage - 55);
						this.notice("Go · new tyres");
					}
					r.cool = 2;
					r.t = rd.w - .75;
				}
				continue;
			}
			const idx = rd.index(r.s), turn = rd.curve[idx], limit = this.speed[idx];
			let nearest = 1e400, behind = 1e400, rivalAhead = false, lead;
			for (const b of this.field) {
				if (b === r || b.done || b.pit) continue;
				const gap = wrap(b.s - r.s, L);
				if (gap < r.v) rivalAhead = true;
				if (r.s > b.s && b.v > r.v - 1.5) behind = Math.min(behind, r.s - b.s);
				if (gap < nearest && Math.abs(b.t - r.t) < w * 1.04) {
					nearest = gap;
					lead = b;
				}
			}
			const drs = k >= 2 && !this.wet && !this.yellow && r.s > L && r.v > 35 && (r !== a || !input.stop) && rivalAhead && Math.abs(turn) < .0016 && Math.abs(rd.curve[rd.index(r.s + 65)]) < .002;
			if (r === a) this.drs = drs;
			const tow = (nearest < 42 && r.v > 21 ? 1.024 : 1) * (drs ? 1.042 : 1);
			if (r === a) {
				const outside = Math.abs(r.t) > rd.w + .26;
				const grip = this.grip, drive = this.motor, max = pace[k] * drive * tow;
				const v = r.v, wetFactor = this.wet ? .79 : 1;
				const cornerGrip = [
					12.8,
					16,
					20,
					24,
					31
				][k] * wetFactor * grip ** 2 * (outside ? .55 : 1);
				const assist = this.c.assist;
				const unwind = !input.steer || this.steer * input.steer < 0;
				const rate = k ? input.steer ? 4.9 : 7.8 : unwind ? 9 : 6.6 - Math.min(v, 30) * .064;
				this.steer += clamp(input.steer - this.steer, -dt * rate, dt * rate);
				const wheelbase = [
					1.035,
					2.62,
					2.86,
					3.1,
					3.38
				][k];
				const lateralDemand = cornerGrip * (assist ? 1.14 : 1.36);
				const angle = Math.min(.53, Math.atan(wheelbase * lateralDemand / Math.max(1, v * v))) * this.steer;
				const demand = v * v * Math.tan(angle) / wheelbase;
				const request = input.stop ? -1 : input.gas ? 1 : 0;
				const prior = r.pedal ?? 0;
				const start = prior * request < 0 ? 0 : prior;
				r.pedal = k ? request : start + clamp(request - start, -dt * 14, dt * (start < 0 ? 12 : 8));
				const brakeInput = Math.max(0, -r.pedal);
				const throttle = Math.max(0, r.pedal);
				const driveForce = accel[k] * drive * throttle * (1 - .46 * Math.pow(v / max, 1.45));
				const resistance = accel[k] * drive * .54 * (v / max) ** 2 + (1 - throttle) * 1.05 + (outside ? 6.2 : 0);
				const brakeForce = brake[k] * grip * (1 + this.c.parts[2] * .046) * (outside ? .56 : 1) * Math.sqrt(wetFactor);
				const brakeUse = brakeInput * (assist ? .72 : .86);
				const traction = k ? .075 * throttle : Math.min(.95, driveForce / cornerGrip) ** 2;
				const available = cornerGrip * Math.sqrt(1 - brakeUse ** 2 - traction);
				const lateral = clamp(demand, -available, available);
				const braking = brakeInput * brakeForce * (1 - .24 * Math.abs(lateral) / cornerGrip);
				const load = Math.abs(lateral) / cornerGrip;
				const scrub = k ? 0 : (.45 + .032 * v) * load ** 2;
				r.v = clamp(v + dt * (driveForce - resistance - braking - scrub), 0, Math.max(v, max));
				const radiusCorrection = clamp(1 - r.t * turn, .68, 1.36);
				const along = v * Math.cos(this.heading) / radiusCorrection;
				const yaw = (k ? 1 : 1 + brakeInput * load * (assist ? .09 : .23)) * lateral / Math.max(v, 1);
				const response = k ? 12 : (unwind ? 22 : 18) * Math.sqrt(wetFactor) * grip;
				this.yawRate += (yaw - this.yawRate) * (1 - Math.exp(-dt * response));
				const straightening = assist ? input.steer ? .72 : 2.65 : .27;
				this.heading = clamp(this.heading + dt * (this.yawRate - turn * along - straightening * this.heading), -1.33, 1.33);
				this.lat = r.v * Math.sin(this.heading);
				r.t += this.lat * dt;
				if (outside) {
					this.off += dt;
					if (this.off > .52 && this.off - dt <= .52) {
						this.warn++;
						if (this.quali || this.warn % 3 === 0) this.penalty(5, "Track limits");
						else this.notice("Track limits · " + this.warn % 3 + "/3");
					}
				} else this.off = 0;
				if (Math.abs(r.t) > rd.w + 3.4) {
					r.t = Math.sign(r.t) * (rd.w + 3.35);
					if (r.cool <= 0) {
						this.contact(Math.abs(this.lat) + r.v * .21);
						r.v *= .42;
					}
					this.heading = -Math.sign(r.t) * .115;
					this.yawRate = 0;
					this.lat = -Math.sign(r.t) * 2.5;
				}
			} else {
				const top = pace[k] * (1 + power(r.id >> 1)) * tow;
				const tyreLoss = 1 - Math.max(0, 35 - r.life) * .004;
				const next = rd.index(r.s + Math.max(3, r.v * .37));
				const apex = clamp(rd.curve[next] * rd.w * (k ? 25 : 16), -rd.w * .57, rd.w * .57);
				let target = Math.min(top, limit * r.skill * tow * tyreLoss);
				const sideClear = (lane) => !this.field.some((b) => b !== r && !b.done && !b.pit && b.t > Math.min(lane, r.t) - w && b.t < Math.max(lane, r.t) + w && Math.abs(wrap(b.s - r.s + L / 2, L) - L / 2) < carLen + 1.5 && (Math.abs(b.t - r.t) >= w || (lane - r.t) * (b.t - r.t) > 0));
				let desired = apex;
				const blue = a.s - r.s > L * .75 && (wrap(r.s - a.s, L) < Math.max(25, a.v * 1.35) || wrap(a.s - r.s, L) < carLen + 9);
				const entry = rd.curve[rd.index(r.s + r.v * .95)];
				const inside = Math.sign(entry);
				if (r.s > (r.checkAfter ?? 0) && r.v > 10 && Math.abs(turn) < .008 && Math.abs(entry) * r.v ** 2 > (k ? 11 : 6) && !blue && !this.yellow) {
					r.checkAfter = r.s + Math.max(35, r.v * 2.2);
					const pressure = behind < r.v * .65;
					const chance = [
						.085,
						.047,
						.026,
						.012
					][this.c.level] * (this.wet ? 1.6 : 1) * (pressure ? 1.45 : 1) * (r.life < 30 ? 1.5 : 1);
					const roll = noise(this.c, 1e3 + r.id + 23 * Math.floor((r.s + r.v * .95) / 60));
					if (roll < chance) r.wideUntil = this.clock + 1.85;
					else if (pressure && behind > carLen + r.v * .15 && nearest > r.v * .8 && this.clock >= (r.moveUntil ?? 0) && roll < .42 + this.c.level * .17) {
						const defend = inside * rd.w * .38;
						if (sideClear(defend)) {
							r.lane = defend;
							r.defendUntil = this.clock + 1.15;
						}
					}
				}
				const committed = this.clock < (r.moveUntil ?? 0) || this.clock < (r.defendUntil ?? 0);
				const mistake = this.clock < (r.wideUntil ?? 0);
				if (committed) desired = r.lane;
				if (mistake) {
					const left = r.wideUntil - this.clock;
					target *= 1 - .17 * Math.min(1, left * 2);
					desired = -Math.sign(apex || entry) * rd.w * .59;
				}
				if (lead && nearest < carLen + Math.max(10, r.v * .87) && r.v > lead.v - 3) {
					const preferred = Math.abs(entry) > .004 ? inside : lead.t > 0 ? -1 : 1;
					const lane1 = lead.t + preferred * w * 1.35, lane2 = lead.t - preferred * w * 1.35;
					const free = (lane) => Math.abs(lane) < rd.w - w * .6 && sideClear(lane);
					if (!committed && !mistake && !blue && !this.yellow) {
						desired = free(lane1) ? lane1 : free(lane2) ? lane2 : r.t;
						if (desired !== r.t) r.moveUntil = this.clock + 1.35;
					}
					const room = Math.max(0, nearest - carLen - .7);
					target = Math.min(target, Math.sqrt(lead.v ** 2 + 2 * brake[k] * .8 * room));
					if (room < .4) target = Math.min(target, Math.max(0, lead.v - .7));
				}
				if (blue) {
					const yieldLane = rd.w * .7 * (r.t < -.6 ? -1 : 1);
					desired = sideClear(yieldLane) ? yieldLane : sideClear(-yieldLane) ? -yieldLane : r.t;
					if (Math.abs(desired) < w && Math.abs(r.t) < w) target = Math.min(target, r.v * .95);
				}
				if (r.id === me(this.c) + 1 && this.c.bond > 70 && r.s > a.s && r.s - a.s < 16 && !blue) {
					desired = -rd.w * .62;
					target *= .963;
				}
				r.lane = sideClear(desired) ? desired : r.t;
				const rate = Math.min(r.v * .32, blue ? 5.5 : 2.4 + this.c.level * .48);
				r.t = clamp(r.t + clamp(r.lane - r.t, -dt * rate, dt * rate), -rd.w + .25, rd.w - .25);
				const thrust = accel[k] * (1 + power(r.id >> 1)) * Math.min(1, r.skill) * (1 - .46 * (r.v / top) ** 1.45 - .54 * (r.v / top) ** 2);
				r.v = clamp(r.v + clamp(target - r.v, -brake[k] * dt, Math.max(0, thrust) * dt), 0, top);
			}
			const old = r.s;
			r.s += r.v * dt * (r === a ? Math.cos(this.heading) / clamp(1 - r.t * turn, .68, 1.36) : 1 / clamp(1 - r.t * turn, .88, 1.12));
			r.life = Math.max(0, r.life - (r.s - old) / L * (r === a ? [
				18,
				10,
				12
			][this.compound] : 13) * (this.wet && r === a && this.compound !== 2 ? 1.4 : 1));
			if (old < 0 && r.s >= 0) r.last = this.clock;
			if (Math.floor(old / L) < Math.floor(r.s / L) && r.s >= L) {
				const lap = this.clock - r.last;
				r.last = this.clock;
				if (!r.best || lap < r.best) r.best = lap;
				if (r.s >= this.target) {
					r.done = true;
					r.time = this.clock;
					if (!this.quali && k >= 3 && !r.stops && !this.wet) {
						r.penalty += 25;
						if (r === a) this.notice("Missed stop +25s");
					}
				} else if (!this.quali && (r === a && this.requested >= 0 || r !== a && !r.stops && k >= 3 && !this.wet && Math.round(r.s / L) === Math.floor(laps(this.c) / 2) + r.id % 2)) {
					r.pit = 8.5 + (r === a ? this.damage * .052 : 0);
					r.v = 0;
					r.t = rd.w + 1.55;
					if (r === a) {
						this.lat = 0;
						this.heading = this.yawRate = this.steer = 0;
						r.pedal = 0;
						this.drs = false;
					}
				}
			}
			if (r.t > rd.w - 1 && r.stops && r.cool > 0 && !r.pit) r.t -= dt * 4;
		}
		for (let i = 0; i < this.field.length; i++) for (let j = i + 1; j < this.field.length; j++) {
			const b = this.field[i], d = this.field[j];
			if (b.done || d.done || b.pit || d.pit) continue;
			const ds = wrap(d.s - b.s + L / 2, L) - L / 2;
			if (Math.abs(ds) >= carLen || Math.abs(b.t - d.t) >= w) continue;
			const rear = ds > 0 ? b : d, front = rear === b ? d : b, dv = rear.v - front.v;
			if ((b === a || d === a) && a.cool <= 0) {
				const other = a === b ? d : b;
				if (Math.abs(dv) > 3.4 || Math.abs(this.lat) > 3) {
					if (rear === a && dv > 3) this.penalty(5, "Causing contact");
					if (rear !== a && dv > 3) rear.penalty += 5;
					this.contact(Math.abs(dv) + Math.abs(this.lat));
					if (other.id === me(this.c) + 1 && !this.quali) this.c.bond = clamp(this.c.bond - 6);
				}
			}
			if (Math.abs(ds) > carLen * .75) {
				rear.s -= Math.min(carLen - Math.abs(ds), Math.max(.01, rear.v * dt));
				rear.v = Math.min(rear.v, front.v * .96);
			} else {
				const push = (w - Math.abs(d.t - b.t)) * .51 * (d.t >= b.t ? 1 : -1);
				b.t -= push;
				d.t += push;
			}
		}
		this.finished = a.done;
	}
	qualifyingGrid() {
		const base = this.speed.reduce((v, s) => v + this.road.step / s, 0) + pace[this.k] / accel[this.k] * .55;
		const n = gridList(this.c).filter((id) => id !== me(this.c) && base / (this.rating(id) * [
			.77,
			.921,
			.982,
			1.018
		][this.c.level]) < this.clock).length;
		return this.invalid || this.you.dnf ? count(this.c) : Math.min(count(this.c), n + 1 + this.c.drop);
	}
	results() {
		return this.field.map((r) => {
			const projected = Math.max(0, this.target - r.s) / Math.max(6, r.s / Math.max(.1, this.clock));
			const due = this.k >= 3 && !this.wet && !r.stops && !r.pit && !r.done ? 8.5 : 0;
			return {
				id: r.id,
				penalty: r.penalty,
				dnf: r.dnf,
				best: r.best,
				time: (r.time || this.clock + projected + r.pit + due) + r.penalty
			};
		}).sort((a, b) => Number(a.dnf) - Number(b.dnf) || a.time - b.time);
	}
};
// src/world/env/Crowd.ts
new T.Color();
new T.Vector3();
// src/career/drive.ts
const snapshot = (h) => ({
	field: h.field,
	clock: h.clock,
	yellow: h.yellow,
	damage: h.damage,
	hits: h.hits,
	warn: h.warn,
	compound: h.compound,
	requested: h.requested,
	off: h.off,
	lat: h.lat,
	heading: h.heading,
	steer: h.steer,
	yawRate: h.yawRate
});
// tools/career-test.ts
const routes = JSON.parse(fs.readFileSync("public/career/routes.json"));
let c = start("Ace", "India", 0, 0);
c.seed = 420;
let secs = 0;
let rounds = 0;
while (!c.champion && c.season <= 6) {
	if (seasonEnd(c)) {
		console.log("season", c.season, c.tier, "place", place(c), "points", c.stats[me(c)], "rep", c.rep, "trust", c.trust, "licence", c.licence, "offers", offers(c));
		contract(c, offers(c).at(-1));
		continue;
	}
	const rd = new Road(venue(c), routes);
	decide(c, c.cash >= 350 ? 0 : 1);
	c.tyre = rain(c) ? 2 : c.tier === 2 ? 1 : 0;
	if (c.cash > repairCost(c)) {
		c.cash -= repairCost(c);
		c.wear = 0;
	}
	for (const q of [true, false]) {
		let h = new Heat(c, rd, q);
		c.active = !q;
		let ticks = 0;
		while (!h.finished && ticks++ < 105e3) {
			const v = h.you.v, t = h.you.t, k = h.k;
			const advance = v * (k ? .14 : .15);
			const curvature = rd.curve[rd.index(h.you.s + advance)];
			const cap = [
				12.8,
				16,
				20,
				24,
				31
			][k] * (h.wet ? .79 : 1) * h.grip ** 2;
			const steer = clamp((curvature * v * v - h.heading * v * 4 - t * 3) / Math.min(Math.max(1, v * v * .49 / [
				1,
				2.62,
				2.86,
				3.1,
				3.38
			][k]), cap * 1.14), -1, 1);
			const ref = h.recommended(h.you.s + v * .29);
			if (!q && c.tier >= 3 && !h.wet && h.you.s > (Math.floor(laps(c) / 2) - .5) * rd.L && !h.you.stops) h.requested = 1;
			h.step(1 / 35, {
				gas: v < ref,
				stop: v > ref + .3,
				steer
			});
			if (!q && ticks === 500) {
				const before = h;
				h = Object.assign(new Heat(c, rd), JSON.parse(JSON.stringify(snapshot(h))));
				h.you = h.field.find((r) => r.id === me(c));
				assert.equal(h.you.s, before.you.s);
			}
		}
		assert.ok(h.finished);
		secs += h.clock;
		if (q) c.grid = h.qualifyingGrid();
		else {
			const rows = h.results();
			assert.ok(rows.every((r) => Number.isFinite(r.time)));
			classify(c, rows, h.hits, h.damage);
			classify(c, rows, h.hits, h.damage);
			assert.equal(c.history.length, ++rounds);
			c = JSON.parse(JSON.stringify(c));
		}
	}
}
console.log("title", c.champion, rounds, secs / 3600, c.champions, c.history.filter((r) => r.dnf).length);
assert.ok(c.champion);
const d = start("New", "Japan", 2, 3);
for (let i = 0; i < 4; i++) {
	d.active = true;
	d.grid = 8;
	classify(d, gridList(d).map((id) => ({
		id,
		penalty: 10,
		dnf: true,
		best: 0,
		time: 100
	})), 3, 86);
}
assert.ok(d.wear > 0 && d.drop > 0 && !promoted(d));
contract(d, 0);
assert.equal(d.tier, 0);
assert.equal(d.season, 2);
assert.ok(d.wear > 0 && d.drop > 0);
console.log("repeat season and penalties passed");
const pilot = start("Safety", "Poland", 0, 1);
pilot.tier = 4;
pilot.grid = 1;
pilot.round = 20;
const road = new Road(venue(pilot), routes);
const timed = new Heat(pilot, road, true);
timed.clock = 1;
timed.reset();
assert.ok(timed.invalid);
assert.equal(timed.qualifyingGrid(), 20);
const safety = new Heat(pilot, road);
safety.clock = 10;
safety.reset();
assert.equal(safety.you.penalty, 5);
safety.contact(30);
assert.equal(safety.damage, 0);
safety.you.cool = 0;
safety.contact(30);
assert.ok(safety.damage > 0);
const rookie = safety.field[1].skill;
pilot.level = 3;
assert.ok(new Heat(pilot, road).field[1].skill > rookie);
pilot.parts[0] = 3;
const motor = safety.motor;
pilot.parts[0] = 0;
assert.ok(safety.motor < motor);
const miss = new Heat(pilot, road);
miss.clock = 600;
miss.you.s = miss.target - .1;
miss.you.v = 40;
miss.step(1 / 60, {
	gas: true,
	stop: false,
	steer: 0
});
assert.ok(miss.finished && miss.you.penalty === 25);
console.log("qualifying, penalties, impact, pace, upgrades and required stop passed");
const pc = start("Pace test", "Canada", 0, 0);
pc.seed = 420;
pc.grid = 1;
const pine = new Road("k1", routes);
const gasOnly = new Heat(pc, pine, true);
while (gasOnly.clock < 45 && !gasOnly.finished) gasOnly.step(1 / 90, {
	gas: true,
	stop: false,
	steer: 0
});
assert.ok(gasOnly.invalid && gasOnly.hits > 0 && gasOnly.you.s < pine.L);
for (const steer of [-1, 1]) {
	const h = new Heat(pc, pine, true);
	h.clock = 0;
	h.you.v = 20;
	for (let i = 0; i < 45; i++) h.step(1 / 90, {
		gas: false,
		stop: false,
		steer
	});
	assert.ok(steer * h.heading > .03 && steer * h.you.t > .12);
}
const times = [];
for (let level = 0; level < 4; level++) {
	const h = new Heat({
		...pc,
		level
	}, pine);
	h.you.t = pine.w + 1;
	for (let i = 0; i < 9e3 && !h.field.some((r) => r.best); i++) h.step(1 / 90, {
		gas: false,
		stop: false,
		steer: 0
	});
	const best = Math.min(...h.field.filter((r) => r.best).map((r) => r.best));
	assert.ok(Number.isFinite(best));
	times.push(best);
	console.log(levels[level], best.toFixed(2));
	if (level) assert.ok(best < times[level - 1]);
}
console.log("steering direction, throttle only and opponent pace checks passed");
const coast = {
	gas: false,
	stop: false,
	steer: 0
};
function sprint(hz, steer) {
	const h = new Heat(pc, pine, true);
	h.clock = 0;
	h.you.v = 20;
	for (let i = 0; i < hz / 2; i++) h.step(1 / hz, {
		...coast,
		steer
	});
	return h;
}
const corner = sprint(90, 1);
assert.ok(corner.you.v < sprint(90, 0).you.v - .2);
assert.ok(Math.abs(sprint(180, 1).you.t - corner.you.t) < .08);
corner.step(1 / 90, {
	...coast,
	stop: true
});
assert.ok(corner.you.pedal < 0 && corner.you.pedal > -1);
corner.reset();
assert.equal(corner.you.pedal, 0);
function duel(seed) {
	const h = new Heat({
		...pc,
		seed
	}, pine);
	h.clock = 5;
	h.field.length = 2;
	for (const r of h.field) {
		r.t = 0;
		r.v = 24;
	}
	return h;
}
const pass = duel(420);
pass.you.s = 24;
pass.you.v = 14;
pass.field[1].s = 12;
for (let i = 0; i < 180; i++) pass.step(1 / 90, coast);
assert.ok(pass.field[1].s > pass.you.s && pass.hits === 0);
const approach = pine.curve.findIndex((turn, i) => i > 10 && Math.abs(turn) < .008 && Math.abs(pine.curve[pine.index(i * pine.step + 22.8)]) * 576 > 6);
assert.ok(approach > 0);
let errors = 0;
let defenses = 0;
for (let seed = 0; seed < 120; seed++) {
	const h = duel(seed);
	const ai = h.field[1];
	ai.s = approach * pine.step + .01;
	h.you.s = ai.s - 10;
	h.step(1 / 90, coast);
	if (ai.defendUntil) defenses++;
	if (ai.wideUntil) {
		errors++;
		const saved = Object.assign(new Heat(h.c, pine), JSON.parse(JSON.stringify(snapshot(h))));
		saved.you = saved.field[0];
		for (let i = 0; i < 120; i++) {
			h.step(1 / 90, coast);
			saved.step(1 / 90, coast);
		}
		assert.deepEqual(saved.field, h.field);
	}
}
assert.ok(errors > 0 && defenses > 0 && errors + defenses < 120);
console.log("Kart scrub, pedal, update rates, clean pass, defense and recovery passed", {
	errors,
	defenses
});
export {};
