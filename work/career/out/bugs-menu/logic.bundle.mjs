// \0rolldown/runtime.js
var __defProp = Object.defineProperty;
var __exportAll = (all, flags) => {
	let target = Object.setPrototypeOf({}, null);
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!(flags & 1)) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return flags & 2 ? target : Object.preventExtensions(target);
};
// src/career/layouts.ts
const courses = {
	k1: {
		corners: [
			[
				128,
				0,
				12
			],
			[
				131,
				50,
				8
			],
			[
				62,
				44,
				8.5
			],
			[
				60,
				90,
				8
			],
			[
				132,
				97,
				9
			],
			[
				138,
				142,
				12
			],
			[
				20,
				152,
				11
			],
			[
				-8,
				104,
				14
			],
			[
				-62,
				113,
				10
			],
			[
				-72,
				152,
				8
			],
			[
				-120,
				147,
				9.5
			],
			[
				-140,
				62,
				15
			],
			[
				-98,
				42,
				8
			],
			[
				-126,
				0,
				8.5
			]
		],
		climb: [
			[0, 0],
			[.13, 1.5],
			[.27, 5],
			[.42, 7.5],
			[.55, 5.5],
			[.7, 1],
			[.83, -1.5],
			[.93, -1]
		]
	},
	k2: {
		corners: [
			[
				142,
				0,
				17
			],
			[
				150,
				58,
				8
			],
			[
				98,
				66,
				9
			],
			[
				92,
				34,
				7.5
			],
			[
				58,
				40,
				8
			],
			[
				66,
				108,
				13
			],
			[
				150,
				112,
				9
			],
			[
				152,
				150,
				9
			],
			[
				40,
				158,
				16
			],
			[
				2,
				96,
				10
			],
			[
				-40,
				100,
				9
			],
			[
				-34,
				152,
				10
			],
			[
				-128,
				150,
				13
			],
			[
				-118,
				92,
				10
			],
			[
				-160,
				78,
				9
			],
			[
				-152,
				0,
				14
			]
		],
		climb: [
			[0, 0],
			[.16, 2.5],
			[.3, 6],
			[.44, 3],
			[.6, 7],
			[.76, 3],
			[.9, .5]
		]
	},
	k3: {
		corners: [
			[
				112,
				0,
				9
			],
			[
				120,
				44,
				11
			],
			[
				172,
				52,
				10
			],
			[
				176,
				104,
				9
			],
			[
				112,
				98,
				9
			],
			[
				104,
				138,
				8
			],
			[
				156,
				146,
				9
			],
			[
				150,
				188,
				11
			],
			[
				44,
				182,
				13
			],
			[
				38,
				128,
				8
			],
			[
				70,
				92,
				9
			],
			[
				40,
				58,
				10
			],
			[
				-22,
				74,
				12
			],
			[
				-14,
				140,
				9
			],
			[
				-60,
				178,
				12
			],
			[
				-132,
				150,
				14
			],
			[
				-96,
				96,
				8
			],
			[
				-140,
				56,
				10
			],
			[
				-132,
				0,
				10
			]
		],
		climb: [
			[0, 0],
			[.1, -1],
			[.25, 3],
			[.4, 9],
			[.52, 12],
			[.64, 8],
			[.78, 3],
			[.92, 0]
		]
	},
	k4: {
		corners: [
			[
				160,
				0,
				10
			],
			[
				152,
				46,
				8
			],
			[
				104,
				40,
				8.5
			],
			[
				84,
				74,
				9
			],
			[
				128,
				104,
				10
			],
			[
				120,
				156,
				12
			],
			[
				64,
				146,
				8.5
			],
			[
				48,
				100,
				11
			],
			[
				8,
				92,
				9
			],
			[
				-6,
				150,
				8
			],
			[
				-52,
				156,
				8.5
			],
			[
				-46,
				100,
				9
			],
			[
				-92,
				84,
				8
			],
			[
				-104,
				142,
				9
			],
			[
				-164,
				138,
				10
			],
			[
				-176,
				60,
				18
			],
			[
				-128,
				40,
				8.5
			],
			[
				-150,
				0,
				8.5
			]
		],
		climb: [
			[0, 0],
			[.12, 3],
			[.24, 9],
			[.36, 12.5],
			[.5, 9],
			[.62, 3],
			[.76, -2],
			[.9, -2]
		]
	},
	"au-1953": {
		runoff: 11,
		trap: 1,
		climb: [
			[0, 0],
			[.3, 1.2],
			[.6, -.8],
			[.85, .6]
		]
	},
	"cn-2004": {
		width: 6.6,
		runoff: 19,
		trap: 2,
		climb: [
			[0, 0],
			[.06, 3],
			[.2, 0],
			[.5, -2],
			[.8, 1]
		]
	},
	"jp-1962": {
		runoff: 14,
		trap: 1,
		climb: [
			[0, 0],
			[.09, -7],
			[.17, 2],
			[.26, 17],
			[.34, 22],
			[.4, 12],
			[.48, 11],
			[.6, 24],
			[.68, 21],
			[.8, 14],
			[.9, 5],
			[.96, 2]
		]
	},
	"bh-2002": {
		width: 6.8,
		runoff: 21,
		trap: 2,
		climb: [
			[0, 0],
			[.14, 2],
			[.26, 9],
			[.4, 3],
			[.56, -4],
			[.7, 6],
			[.84, 3]
		]
	},
	"sa-2021": {
		width: 5.7,
		climb: [
			[0, 0],
			[.3, 1.4],
			[.65, .4],
			[.85, 1.8]
		]
	},
	"us-2022": {
		width: 6.2,
		runoff: 6,
		climb: [
			[0, 0],
			[.3, .8],
			[.55, 1.4],
			[.64, 4.5],
			[.7, 1],
			[.9, 0]
		]
	},
	"ca-1978": {
		width: 5.7,
		runoff: 8,
		climb: [
			[0, 0],
			[.3, 1.2],
			[.6, 3],
			[.8, .6]
		]
	},
	"mc-1929": {
		width: 5,
		climb: [
			[0, 0],
			[.08, 4],
			[.2, 36],
			[.27, 41],
			[.36, 26],
			[.42, 12],
			[.5, 4],
			[.66, .6],
			[.85, -1]
		]
	},
	"es-1991": {
		runoff: 18,
		trap: 1,
		climb: [
			[0, 0],
			[.12, 4],
			[.24, 12],
			[.36, 22],
			[.45, 25],
			[.56, 6],
			[.68, 9],
			[.8, 20],
			[.9, 10]
		]
	},
	"at-1969": {
		runoff: 18,
		trap: 1,
		climb: [
			[0, 0],
			[.09, 18],
			[.26, 46],
			[.33, 60],
			[.46, 40],
			[.58, 23],
			[.7, 14],
			[.84, 6],
			[.95, 0]
		]
	},
	"gb-1948": {
		width: 6.6,
		runoff: 19,
		trap: 1,
		climb: [
			[0, 0],
			[.2, -4],
			[.45, 2],
			[.62, 7],
			[.8, 3]
		]
	},
	"be-1925": {
		runoff: 15,
		trap: 1,
		climb: [
			[0, 0],
			[.04, 5],
			[.12, -20],
			[.145, -23],
			[.185, 14],
			[.33, 58],
			[.42, 45],
			[.52, 6],
			[.6, -20],
			[.68, -40],
			[.8, -26],
			[.92, -8]
		]
	},
	"hu-1986": {
		runoff: 15,
		trap: 1,
		climb: [
			[0, 0],
			[.13, -14],
			[.24, -28],
			[.36, -6],
			[.52, -10],
			[.68, -20],
			[.85, -10],
			[.95, -2]
		]
	},
	"nl-1948": {
		width: 5.6,
		runoff: 9,
		trap: 1,
		climb: [
			[0, 0],
			[.08, 6],
			[.18, 11],
			[.3, 3],
			[.42, 8],
			[.56, 2],
			[.72, 7],
			[.88, 1],
			[.95, 3]
		]
	},
	"it-1922": {
		runoff: 17,
		trap: 1,
		climb: [
			[0, 0],
			[.25, 3],
			[.42, 9],
			[.55, 0],
			[.68, -5],
			[.85, -2]
		]
	},
	"es-2026": {
		width: 6,
		runoff: 8,
		climb: [
			[0, 0],
			[.18, 5],
			[.34, 22],
			[.45, 14],
			[.6, 4],
			[.8, 8],
			[.92, 2]
		]
	},
	"az-2016": {
		width: 5.3,
		climb: [
			[0, 0],
			[.18, 1],
			[.36, 13],
			[.46, 25],
			[.56, 18],
			[.66, 3],
			[.85, -1]
		]
	},
	"sg-2008": {
		width: 5.6,
		climb: [
			[0, 0],
			[.3, 2.5],
			[.55, 4],
			[.8, 1]
		]
	},
	"us-2012": {
		width: 6.8,
		runoff: 18,
		trap: 2,
		climb: [
			[0, 0],
			[.066, 24],
			[.14, 14],
			[.27, 10],
			[.4, -6],
			[.56, -10],
			[.72, 1],
			[.86, -4],
			[.95, -3]
		]
	},
	"mx-1962": {
		width: 6.2,
		runoff: 15,
		trap: 2,
		climb: [
			[0, 0],
			[.4, 2.2],
			[.75, .8]
		]
	},
	"br-1940": {
		runoff: 13,
		trap: 2,
		climb: [
			[0, 0],
			[.05, -6],
			[.14, -22],
			[.3, -36],
			[.42, -25],
			[.55, -34],
			[.66, -40],
			[.76, -36],
			[.88, -14],
			[.96, -3]
		]
	},
	"us-2023": {
		width: 6.4,
		climb: [
			[0, 0],
			[.4, 2],
			[.75, -1]
		]
	},
	"qa-2004": {
		width: 6,
		runoff: 21,
		trap: 1,
		climb: [
			[0, 0],
			[.4, 2],
			[.7, -1.4]
		]
	},
	"ae-2009": {
		width: 6.4,
		runoff: 12,
		trap: 2,
		climb: [
			[0, 0],
			[.18, 4],
			[.45, 0],
			[.75, 3]
		]
	},
	"it-1914": {
		width: 6.4,
		runoff: 18,
		trap: 1,
		climb: [
			[0, 0],
			[.1, 12],
			[.22, 30],
			[.33, 10],
			[.45, 2],
			[.58, 34],
			[.7, 14],
			[.86, 0]
		]
	},
	"de-1932": {
		width: 6.4,
		runoff: 15,
		trap: 2,
		climb: [
			[0, 0],
			[.4, 2],
			[.7, -1]
		]
	},
	"it-1953": {
		width: 5.6,
		runoff: 11,
		trap: 1,
		climb: [
			[0, 0],
			[.22, 2],
			[.36, 8],
			[.45, 30],
			[.56, 14],
			[.66, 26],
			[.76, 12],
			[.88, 2]
		]
	}
};
/** walls beside the road instead of open runoff */
const streets = /* @__PURE__ */ new Set([
	"mc-1929",
	"sg-2008",
	"az-2016",
	"sa-2021",
	"us-2023"
]);
/** Rounded polygon to points, starting at (0, 0) on the first straight and heading along +x. */
function trace(corners, step) {
	const n = corners.length;
	const pts = [];
	const push = (ax, az, bx, bz) => {
		const d = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(d / step));
		for (let i = 0; i < k; i++) pts.push([ax + (bx - ax) * i / k, az + (bz - az) * i / k]);
	};
	let from = [0, 0];
	for (let i = 0; i < n; i++) {
		const [px, pz] = i ? corners[i - 1] : corners[n - 1];
		const [x, z, r] = corners[i];
		const [qx, qz] = corners[(i + 1) % n];
		const inA = Math.atan2(z - pz, x - px), outA = Math.atan2(qz - z, qx - x);
		const turn = Math.atan2(Math.sin(outA - inA), Math.cos(outA - inA));
		const cut = r * Math.tan(Math.abs(turn) / 2);
		const sx = x - Math.cos(inA) * cut, sz = z - Math.sin(inA) * cut;
		push(from[0], from[1], sx, sz);
		const side = Math.sign(turn);
		const cx = sx - Math.sin(inA) * r * side, cz = sz + Math.cos(inA) * r * side;
		const k = Math.max(2, Math.round(Math.abs(turn) * r / step));
		for (let j = 0; j < k; j++) {
			const a = inA + turn * j / k;
			pts.push([cx + Math.sin(a) * r * side, cz - Math.cos(a) * r * side]);
		}
		from = [x + Math.cos(outA) * cut, z + Math.sin(outA) * cut];
	}
	push(from[0], from[1], 0, 0);
	return pts;
}
/** Smooth closed curve through [fraction, metres] knots. */
function profile(knots, u) {
	const n = knots.length;
	let i = 0;
	while (i < n - 1 && knots[i + 1][0] <= u) i++;
	const at = (k) => {
		const w = Math.floor(k / n), [f, h] = knots[(k % n + n) % n];
		return [f + w, h];
	};
	const [x0, y0] = at(i - 1), [x1, y1] = at(i), [x2, y2] = at(i + 1), [x3, y3] = at(i + 2);
	const d = x2 - x1, t = (u - x1) / d;
	const s0 = (y1 - y0) / (x1 - x0), s1 = (y2 - y1) / d, s2 = (y3 - y2) / (x3 - x2);
	const tan = (a, b) => a * b <= 0 ? 0 : 2 * a * b / (a + b);
	const m1 = tan(s0, s1) * d, m2 = tan(s1, s2) * d;
	const t2 = t * t, t3 = t2 * t;
	return (2 * t3 - 3 * t2 + 1) * y1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * y2 + (t3 - t2) * m2;
}
// src/career/season.ts
const roles = [
	"Lead driver",
	"Equal status",
	"Support driver"
];
const roleNotes = [
	"10% more resource points",
	"No team orders",
	"10% fewer resource points, softer target"
];
const asks = [
	"More pay",
	"Softer target",
	"Development say"
];
const askNotes = [
	"25% more per race",
	"Two places easier",
	"15% more resource points"
];
const wants = [
	[
		"top",
		"clean",
		"gain"
	],
	[
		"top",
		"mate",
		"grid"
	],
	[
		"top",
		"podium",
		"mate"
	],
	[
		"top",
		"gain",
		"points"
	],
	[
		"top",
		"grid",
		"clean"
	],
	[
		"top",
		"podium",
		"clean"
	],
	[
		"top",
		"points",
		"gold"
	],
	[
		"top",
		"gold",
		"mate"
	],
	[
		"top",
		"podium",
		"grid"
	],
	[
		"top",
		"podium",
		"mate"
	],
	[
		"top",
		"clean",
		"gain"
	]
];
const share$1 = {
	top: .5,
	mate: .55,
	clean: .4,
	podium: .3,
	grid: .5,
	gain: .35,
	points: .7,
	gold: 1
};
const text = (k, aim) => ({
	top: "Finish in the top " + aim,
	mate: "Beat your teammate",
	clean: "Race without contact",
	podium: "Finish on the podium",
	grid: "Qualify in the top " + aim,
	gain: "Gain two places in a race",
	points: "Score points",
	gold: "Earn practice golds"
})[k];
const beatMate = (r) => !r.dnf && r.place - 1 < r.results.findIndex((x) => x.id === r.team * 2 + 1);
const test = {
	top: (r, aim) => Number(!r.dnf && r.place <= aim),
	mate: (r) => Number(beatMate(r)),
	clean: (r) => Number(!r.hits && !r.dnf),
	podium: (r) => Number(!r.dnf && r.place <= 3),
	grid: (r, aim) => Number(r.grid <= aim),
	gain: (r) => Number(!r.dnf && r.grid - r.place >= 2),
	points: (r) => Number(r.points > 0),
	gold: (r) => r.golds ?? 0
};
/** What a team would offer for the coming season, including anything already won in talks. */
function terms$1(c, team, tier) {
	const keen = interest$1(c, team), talk = c.talks[team];
	const gap = rating(c, me(c)).overall - rating({
		...c,
		tier
	}, team * 2 + 1).overall;
	const role = c.season === 1 && !c.history.length ? 1 : gap > 2 ? 0 : gap < -8 ? 2 : 1;
	const lift = clamp$1((.8 + keen / 200 + (c.met.includes(team) ? .12 : 0)) * (talk?.ok && talk.ask === 0 ? 1.25 : 1), .8, 1.8);
	const wage = Math.round(pay(team) * lift / 10) * 10;
	return {
		team,
		pay: wage,
		win: Math.round(wage * .6 / 10) * 10,
		role,
		target: Math.min(count({
			...c,
			tier
		}) - 2, target(team) + (role === 2 ? 1 : 0) + (talk?.ok && talk.ask === 1 ? 2 : 0)),
		say: !!talk?.ok && talk.ask === 2
	};
}
function sign(c, team = c.team) {
	const t = terms$1(c, team, c.tier), rounds = calendars[c.tier].length;
	const goals = wants[team].map((kind) => ({
		kind,
		need: Math.max(1, Math.ceil(rounds * share$1[kind])),
		done: false
	}));
	c.deal = {
		...t,
		goals,
		review: 0
	};
	c.talks = {};
	c.met = [];
}
const aim = (c) => c.deal?.target ?? target(c.team);
const prizes = (c) => [
	"+" + (c.deal.pay * 2).toLocaleString("en-US") + " cr",
	"+6 reputation",
	"+" + goalRp(c) + " RP"
];
const goalRp = (c) => 150 + 60 * c.tier;
/** Contract objectives for the season, measured from this season's reports. */
function contractGoals(c) {
	const runs = c.history.filter((r) => r.season === c.season), extra = seasonEnd(c) ? 0 : golds(c), prize = prizes(c);
	return c.deal.goals.map((g, i) => ({
		text: text(g.kind, aim(c)),
		need: g.need,
		done: g.done,
		reward: prize[i],
		have: Math.min(g.need, runs.reduce((a, r) => a + test[g.kind](r, aim(c)), g.kind === "gold" ? extra : 0))
	}));
}
/** Ask one thing of a team before signing. A refusal cools their interest, and there is no second try. */
function negotiate(c, team, ask) {
	if (!seasonEnd(c) || c.talks[team] || !asks[ask]) return;
	const ok = noise(c, 410 + team * 7 + ask) < clamp$1((interest$1(c, team) - 30) / 65, .12, .92);
	c.talks[team] = {
		ask,
		ok
	};
	if (!ok && !own(c, team)) c.fame[team] = clamp$1(c.fame[team] - 6);
}
const askChance = (c, team) => {
	const p = clamp$1((interest$1(c, team) - 30) / 65, .12, .92);
	return p > .7 ? "Likely" : p > .4 ? "Even" : "Unlikely";
};
const demand = [
	20,
	47,
	64,
	25,
	57,
	76,
	15,
	50,
	86,
	98,
	10
];
const firstFame = (c) => demand.map((d) => clamp$1(50 + c.rep + .28 * c.trust + .14 * c.bond - 2 * c.licence - d));
/** Whether this is the team you already drive for. Leaving karts, every formula team is a new one. */
const own = (c, team) => team === c.team && !(!c.tier && nextTier(c) > 0);
const interest$1 = (c, team) => Math.round(own(c, team) ? c.trust : c.fame[team]);
/** Reputation moves with you: every team hears about it. */
function renown(c, by) {
	c.rep = clamp$1(c.rep + by);
	c.fame = c.fame.map((f) => clamp$1(f + by * .5));
}
function watch(c, r) {
	const scale = clamp$1(10 / calendars[c.tier].length, .42, 1.8);
	c.fame = c.fame.map((f, i) => {
		const best = r.results.findIndex((x) => x.id >> 1 === i && x.id !== r.team * 2);
		const step = r.dnf ? -1.5 : clamp$1((target(i) - r.place) * .5, -1.4, 3) + (r.place === 1 ? 2 : 0) + (best < 0 ? 0 : r.place - 1 < best ? 1 : -.3);
		return clamp$1(f + (step - Math.min(2, r.hits * .4) - r.penalty * .1) * scale);
	});
}
/** Whether a quiet word with this team is possible this round. */
const canMeet = (c, team) => team !== c.team && !c.grid && !c.active && !seasonEnd(c) && c.metRound !== c.round && interest$1(c, team) >= 25 && !c.met.includes(team) && team < count(c) / 2;
function meet(c, team) {
	if (!canMeet(c, team)) return "";
	c.metRound = c.round;
	c.met.push(team);
	c.fame[team] = clamp$1(c.fame[team] + 10);
	if (noise(c, 455 + team) > .25) return teamName(c.tier, team) + " liked what they heard. Their next offer will pay more.";
	c.trust = clamp$1(c.trust - 10);
	wire(c, "Rumour", c.name + " seen with " + teamName(c.tier, team), teamName(c.tier, c.team) + " were not told about the meeting.");
	return "The meeting leaked. " + teamName(c.tier, c.team) + " trust you less.";
}
const specialists = [
	"Ines Falk",
	"Tomas Rehn",
	"Hana Okada",
	"Owen Pryce"
];
const easy = [
	"finish",
	"clean",
	"mate",
	"gold"
];
const hard = [
	"podium",
	"fast",
	"gain",
	"grid"
];
const taskText = (c, k) => ({
	finish: "Finish in the top " + aim(c),
	grid: "Qualify in the top " + Math.max(1, aim(c) - 2),
	gain: "Gain three places in the race",
	clean: "Finish without contact",
	mate: "Beat your teammate",
	fast: "Set the fastest lap of the race",
	gold: "Earn a practice gold",
	podium: "Finish on the podium"
})[k];
const perkText = [
	"",
	"Next upgrade costs 30% less",
	"Next upgrade costs half and cannot fail"
];
function did(c, k, r) {
	if (k === "gold") return (r.golds ?? 0) > 0;
	if (k === "grid") return r.grid <= Math.max(1, aim(c) - 2);
	if (r.dnf) return false;
	return {
		finish: r.place <= aim(c),
		gain: r.grid - r.place >= 3,
		clean: !r.hits,
		mate: beatMate(r),
		fast: !!r.fast,
		podium: r.place <= 3
	}[k];
}
/** One of the department heads drops by on every other weekend with two goals to choose from. */
function visit(c) {
	c.visit = void 0;
	if (seasonEnd(c) || (c.round + c.season) % 2) return;
	const n = (k) => Math.floor(noise(c, k) * 4) % 4;
	c.visit = {
		dept: n(481),
		tasks: [easy[n(482)], hard[n(483)]],
		pick: -1
	};
}
const facilityCost = (c, dept) => Math.round(2200 * (1 + c.fac[dept]) * (1 + .35 * c.tier) / 50) * 50;
function build(c, dept) {
	if (c.fac[dept] >= 3 || c.cash < facilityCost(c, dept) || c.active || seasonEnd(c)) return;
	c.cash -= facilityCost(c, dept);
	c.fac[dept]++;
}
/** Free practice is short: choose which programmes matter this weekend. */
const sessionsFor = (c) => isSprint(c) ? 1 : Math.min(programmesFor(c).length, [
	2,
	2,
	3,
	3,
	3
][c.tier]);
const sessionsLeft = (c) => Math.max(0, sessionsFor(c) - c.sessions);
const golds = (c) => Object.values(c.practice).filter((g) => g === 3).length;
const weekendNotes = {
	track: "More grip",
	tyre: "Slower tyre wear",
	quali: "More downforce",
	energy: "Bigger battery",
	race: "Stronger brakes"
};
/** What this weekend's practice adds to the car, in percent. */
function weekendFx(c) {
	const g = (k) => c.practice[k] ?? 0;
	return {
		grip: g("track") * .12,
		tyre: g("tyre") * 2.5,
		aero: g("quali") * .25,
		energy: g("energy") * 3,
		brake: g("race") * .6
	};
}
/** Share of the race's resource points kept, from your role and what you negotiated. */
const rpShare = (c) => 1 + [
	.1,
	0,
	-.1
][c.deal.role] + (c.deal.say ? .15 : 0);
const tally = (f) => (c) => c.history.filter(f).length;
const streak = (f) => (c) => {
	let best = 0, run = 0;
	for (const r of c.history) best = Math.max(best, run = f(r) ? run + 1 : 0);
	return best;
};
const won = (r) => !r.dnf && r.place === 1;
const accolades$1 = [
	{
		id: "win1",
		name: "First win",
		text: "Win a race",
		need: 1,
		stat: "racecraft",
		up: 1,
		have: tally(won)
	},
	{
		id: "win10",
		name: "Winning habit",
		text: "Win 10 races",
		need: 10,
		stat: "racecraft",
		up: 2,
		have: tally(won)
	},
	{
		id: "win30",
		name: "Dominant",
		text: "Win 30 races",
		need: 30,
		stat: "pace",
		up: 2,
		have: tally(won)
	},
	{
		id: "pod5",
		name: "Champagne",
		text: "Finish on the podium 5 times",
		need: 5,
		stat: "racecraft",
		up: 1,
		have: tally((r) => !r.dnf && r.place <= 3)
	},
	{
		id: "pod25",
		name: "Regular guest",
		text: "Finish on the podium 25 times",
		need: 25,
		stat: "racecraft",
		up: 2,
		have: tally((r) => !r.dnf && r.place <= 3)
	},
	{
		id: "pole1",
		name: "Front of the grid",
		text: "Start a race from pole",
		need: 1,
		stat: "pace",
		up: 1,
		have: tally((r) => r.grid === 1)
	},
	{
		id: "pole10",
		name: "Saturday specialist",
		text: "Start 10 races from pole",
		need: 10,
		stat: "pace",
		up: 2,
		have: tally((r) => r.grid === 1)
	},
	{
		id: "fast5",
		name: "Purple patch",
		text: "Set 5 fastest laps",
		need: 5,
		stat: "pace",
		up: 1,
		have: tally((r) => !!r.fast)
	},
	{
		id: "climb",
		name: "Charge",
		text: "Gain 6 places in one race",
		need: 6,
		stat: "racecraft",
		up: 1,
		have: (c) => Math.max(0, ...c.history.map((r) => r.dnf ? 0 : r.grid - r.place))
	},
	{
		id: "clean5",
		name: "Clean hands",
		text: "Finish 5 races in a row without contact",
		need: 5,
		stat: "awareness",
		up: 2,
		have: streak((r) => !r.hits && !r.dnf)
	},
	{
		id: "fin10",
		name: "Bulletproof",
		text: "Finish 10 races in a row",
		need: 10,
		stat: "awareness",
		up: 1,
		have: streak((r) => !r.dnf)
	},
	{
		id: "rain",
		name: "Rain master",
		text: "Win in the wet",
		need: 1,
		stat: "awareness",
		up: 2,
		have: tally((r) => won(r) && !!r.wet)
	},
	{
		id: "street",
		name: "Between the walls",
		text: "Win on a street circuit",
		need: 1,
		stat: "awareness",
		up: 1,
		have: tally((r) => won(r) && streets.has(r.track))
	},
	{
		id: "mate15",
		name: "Number one",
		text: "Beat your teammate 15 times",
		need: 15,
		stat: "racecraft",
		up: 1,
		have: tally(beatMate)
	},
	{
		id: "rival3",
		name: "Settled scores",
		text: "Win 3 rivalries",
		need: 3,
		stat: "racecraft",
		up: 1,
		have: (c) => c.rivalsBeaten
	},
	{
		id: "gold15",
		name: "Homework done",
		text: "Earn 15 practice golds",
		need: 15,
		stat: "experience",
		up: 1,
		have: (c) => c.history.reduce((a, r) => a + (r.golds ?? 0), 0)
	},
	{
		id: "built12",
		name: "Development driver",
		text: "Fit 12 upgrades",
		need: 12,
		stat: "experience",
		up: 1,
		have: (c) => c.built
	},
	{
		id: "f1",
		name: "Dream seat",
		text: "Reach F1",
		need: 1,
		stat: "experience",
		up: 2,
		have: (c) => Number(c.tier === 4)
	},
	{
		id: "title",
		name: "Champion",
		text: "Win any championship",
		need: 1,
		stat: "pace",
		up: 1,
		have: (c) => c.champions.length
	},
	{
		id: "world",
		name: "World Champion",
		text: "Win the F1 title",
		need: 1,
		stat: "pace",
		up: 3,
		have: (c) => c.champions.filter((x) => x === classes[4]).length
	}
];
const boost = (c, stat) => accolades$1.reduce((a, x) => a + (x.stat === stat && c.badges.includes(x.id) ? x.up : 0), 0);
function award(c) {
	for (const a of accolades$1) {
		if (c.badges.includes(a.id) || a.have(c) < a.need) continue;
		c.badges.push(a.id);
		post(c, "Accolade", a.name, a.text, "+" + a.up + " " + a.stat);
	}
}
const post = (c, tag, title, body, gain = "", bad = false) => void c.inbox.push({
	tag,
	title,
	text: body,
	gain,
	bad
});
function wire(c, tag, title, body) {
	c.wire.push({
		tag,
		title,
		body,
		season: c.season,
		round: c.round
	});
	c.wire = c.wire.slice(-40);
}
/** Everything around the car that reacts to a race. Call once the report is in the history and before the round moves on. */
function afterRace(c, r) {
	watch(c, r);
	if (r.place === 1 && !r.dnf) {
		c.cash += c.deal.win;
		r.cash += c.deal.win;
	}
	contractGoals(c).forEach((g, i) => {
		const goal = c.deal.goals[i];
		if (goal.done || g.have < g.need) return;
		goal.done = true;
		if (i === 0) c.cash += c.deal.pay * 2;
		else if (i === 1) renown(c, 6);
		else c.rp += goalRp(c);
		post(c, "Contract objective", g.text, g.need + " of " + g.need + " this season", g.reward);
	});
	const v = c.visit;
	if (v && v.pick >= 0) {
		const kind = v.tasks[v.pick], ok = did(c, kind, r);
		if (ok) c.perk[v.dept] = Math.max(c.perk[v.dept], v.pick + 1);
		post(c, "Specialist goal", ok ? taskText(c, kind) : "Goal missed", ok ? specialists[v.dept] + " kept the promise." : taskText(c, kind), ok ? perkText[v.pick + 1] : "", !ok);
	}
	c.visit = void 0;
}
/** Half-way talk with the team, and the settling up at the end of the season. Call after the round has moved on. */
function review(c) {
	const rounds = calendars[c.tier].length, goals = contractGoals(c), d = c.deal;
	if (!d.review && c.round >= Math.floor(rounds / 2) && c.round < rounds) {
		const good = goals.filter((g) => g.have / g.need >= c.round / rounds * .85).length;
		d.review = good >= 2 ? 1 : good ? 2 : 3;
		c.trust = clamp$1(c.trust + [
			0,
			6,
			0,
			-10
		][d.review]);
		if (d.review === 1) c.cash += d.pay;
		post(c, "Mid-season review", [
			"",
			"The team is happy",
			"More is expected",
			"Your seat is at risk"
		][d.review], good + " of 3 objectives on schedule", [
			"",
			"+" + d.pay + " cr, +6 trust",
			"",
			"−10 trust"
		][d.review], d.review === 3);
	}
	if (!seasonEnd(c)) return;
	const met = goals.filter((g) => g.done).length;
	if (met === 3) {
		c.cash += d.pay * 3;
		renown(c, 6);
		c.trust = clamp$1(c.trust + 8);
	} else if (met < 2) {
		renown(c, -4);
		c.trust = clamp$1(c.trust - (met ? 5 : 14));
	}
	post(c, "Contract settled", met + " of 3 objectives met", [
		"The team is weighing up its options.",
		"The team wanted more.",
		"A solid season.",
		"Everything the team asked for."
	][met], met === 3 ? "+" + d.pay * 3 + " cr, +6 reputation" : "", met < 2);
}
/** Moves drivers around between seasons. `c` still holds last season; returns the line-up for the next one. */
function shuffle(c, team, tier) {
	const mine = team * 2, moves = [], name = (d) => drivers$1[d];
	const table = order(c).filter((i) => i !== me(c));
	let seats;
	if (tier !== c.tier) {
		seats = c.seats.map((_, i) => (i + tier * 3) % 22);
		const size = count({
			...c,
			tier
		}), up = table.slice(0, 3).map((i) => c.seats[i]).filter((d) => !seats.slice(0, size).includes(d));
		up.forEach((d, k) => {
			let at = Math.floor(noise(c, 520 + k) * size);
			while (at === mine || up.includes(seats[at])) at = (at + 1) % size;
			const other = seats.indexOf(d);
			if (other >= 0) seats[other] = seats[at];
			seats[at] = d;
			moves.push([name(d) + " moves up to " + classes[tier], "Joining " + teamName(tier, at >> 1) + " after a strong " + classes[c.tier] + " season."]);
		});
	} else {
		seats = c.seats.slice();
		const old = me(c);
		if (old !== mine) {
			moves.push([name(seats[mine]) + " takes your seat at " + teamName(c.tier, c.team), "You replace them at " + teamName(c.tier, team) + "."]);
			[seats[old], seats[mine]] = [seats[mine], seats[old]];
		}
		const byCar = [...table].sort((a, b) => power(b >> 1) - power(a >> 1));
		const over = (i) => byCar.indexOf(i) - table.indexOf(i);
		const free = table.filter((i) => i !== mine && i !== old);
		const risers = [...free].sort((a, b) => over(b) - over(a)), fallers = [...risers].reverse();
		const used = /* @__PURE__ */ new Set();
		for (const up of risers) {
			if (used.size >= 4 + 2 * Math.floor(noise(c, 530) * 2)) break;
			const down = fallers.find((i) => !used.has(i) && !used.has(up) && i !== up && over(i) < over(up) && power(i >> 1) > power(up >> 1));
			if (down === void 0 || over(up) < 1) continue;
			used.add(up).add(down);
			[seats[up], seats[down]] = [seats[down], seats[up]];
			moves.push([name(seats[down]) + " signs for " + teamName(c.tier, down >> 1), name(seats[up]) + " goes the other way to " + teamName(c.tier, up >> 1) + "."]);
		}
		const pool = drivers$1.map((_, d) => d).filter((d) => !seats.includes(d));
		const last = free.filter((i) => !used.has(i)).slice(-2);
		for (const [k, i] of last.entries()) {
			if (!pool.length || k && noise(c, 540) < .5) break;
			const d = pool.splice(Math.floor(noise(c, 545 + k) * pool.length), 1)[0], gone = seats[i];
			seats[i] = d;
			moves.push([name(d) + " joins " + teamName(c.tier, i >> 1), name(gone) + " leaves the series."]);
		}
	}
	c.moves = moves;
	return seats;
}
/** A line of speculation for the paddock feed, from who is really over- or under-performing. */
function rumour(c) {
	if (c.round < 2 || seasonEnd(c)) return void 0;
	const table = order(c).filter((i) => i !== me(c)), i = table[Math.floor(fixedNoise(c.season * 13 + c.round) * Math.min(6, table.length))];
	const better = teams$1.slice(0, count(c) / 2).map((_, t) => t).filter((t) => power(t) > power(i >> 1) && t !== c.team);
	if (!better.length) return void 0;
	const to = better[Math.floor(fixedNoise(c.season * 7 + c.round * 3) * better.length)];
	return {
		tag: "Rumour",
		title: teamName(c.tier, to) + " are watching " + nameOf(c, i),
		body: "P" + (order(c).indexOf(i) + 1) + " in the standings with " + teamName(c.tier, i >> 1) + "."
	};
}
const age = (c, seat) => 17 + c.tier + Math.floor(fixedNoise(driverAt(c, seat) * 2.3) * (4 + 3 * c.tier)) + Math.max(0, c.season - 1);
// src/career/hub/flags.ts
const names = new Intl.DisplayNames(["en"], { type: "region" });
const h = (...c) => c.map((x, i) => `<path fill="${x}" d="M0 ${i * 20 / c.length}h30v${20 / c.length}H0z"/>`).join("");
const v = (...c) => c.map((x, i) => `<path fill="${x}" d="M${i * 30 / c.length} 0h${30 / c.length}v20H${i * 30 / c.length}z"/>`).join("");
const disc = (bg, c, x = 15, r = 6) => `<path fill="${bg}" d="M0 0h30v20H0z"/><circle fill="${c}" cx="${x}" cy="10" r="${r}"/>`;
const cross = (bg, a, b = a) => `<path fill="${bg}" d="M0 0h30v20H0z"/><path fill="${a}" d="M8 0h5v20H8zM0 7.5h30v5H0z"/><path fill="${b}" d="M9.3 0h2.4v20H9.3zM0 8.8h30v2.4H0z"/>`;
const star = (x, y, r, c) => `<path fill="${c}" d="M${Array.from({ length: 10 }, (_, i) => {
	const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .4 : r;
	return (x + q * Math.cos(a)).toFixed(1) + " " + (y + q * Math.sin(a)).toFixed(1);
}).join("L")}z"/>`;
const art$1 = {
	KR: disc("#fff", "#cd2e3a", 15, 5) + "<path fill=\"#0047a0\" d=\"M10 10a5 5 0 0 0 10 0z\"/>",
	JP: disc("#fff", "#bc002d"),
	CR: h("#002b7f", "#fff", "#ce1126", "#ce1126", "#fff", "#002b7f"),
	AR: h("#74acdf", "#fff", "#74acdf") + "<circle fill=\"#f6b40e\" cx=\"15\" cy=\"10\" r=\"2\"/>",
	DE: h("#111", "#d00", "#ffce00"),
	LB: h("#ed1c24", "#fff", "#fff", "#ed1c24") + "<path fill=\"#00a651\" d=\"M15 5.5l4 8h-8z\"/>",
	PT: "<path fill=\"#060\" d=\"M0 0h12v20H0z\"/><path fill=\"#f00\" d=\"M12 0h18v20H12z\"/><circle fill=\"#ff0\" cx=\"12\" cy=\"10\" r=\"3.6\"/>",
	IN: h("#ff9933", "#fff", "#138808") + "<circle fill=\"#000080\" cx=\"15\" cy=\"10\" r=\"2\"/>",
	IT: v("#009246", "#fff", "#ce2b37"),
	FR: v("#002395", "#fff", "#ed2939"),
	IE: v("#169b62", "#fff", "#ff883e"),
	MX: v("#006847", "#fff", "#ce1126") + "<circle fill=\"#8a5a2b\" cx=\"15\" cy=\"10\" r=\"2\"/>",
	NL: h("#ae1c28", "#fff", "#21468b"),
	AT: h("#ed2939", "#fff", "#ed2939"),
	PL: h("#fff", "#dc143c"),
	UA: h("#0057b7", "#ffd700"),
	CO: h("#fcd116", "#fcd116", "#003893", "#ce1126"),
	GH: h("#ce1126", "#fcd116", "#006b3f") + star(15, 10, 3.2, "#111"),
	SN: v("#00853f", "#fdef42", "#e31b23") + star(15, 10, 3, "#00853f"),
	NG: v("#008751", "#fff", "#008751"),
	BD: disc("#006a4e", "#f42a41", 13.5),
	TR: disc("#e30a17", "#fff", 11, 5) + "<circle fill=\"#e30a17\" cx=\"12.4\" cy=\"10\" r=\"4\"/>" + star(17.6, 10, 2.4, "#fff"),
	HK: disc("#de2910", "#fff", 15, 4),
	BR: "<path fill=\"#009b3a\" d=\"M0 0h30v20H0z\"/><path fill=\"#fedf00\" d=\"M15 2l12 8-12 8L3 10z\"/><circle fill=\"#002776\" cx=\"15\" cy=\"10\" r=\"4.2\"/>",
	DK: cross("#c60c30", "#fff"),
	SE: cross("#006aa7", "#fecc00"),
	NO: cross("#ba0c2f", "#fff", "#00205b"),
	FI: cross("#fff", "#003580"),
	CZ: h("#fff", "#d7141a") + "<path fill=\"#11457e\" d=\"M0 0l15 10L0 20z\"/>",
	ES: h("#aa151b", "#f1bf00", "#f1bf00", "#aa151b"),
	BE: v("#111", "#fae042", "#ed2939"),
	CH: "<path fill=\"#d52b1e\" d=\"M0 0h30v20H0z\"/><path fill=\"#fff\" d=\"M13 4h4v12h-4zM9 8h12v4H9z\"/>",
	US: h("#b22234", "#fff", "#b22234", "#fff", "#b22234", "#fff", "#b22234") + "<path fill=\"#3c3b6e\" d=\"M0 0h13v11H0z\"/>",
	CA: v("#d52b1e", "#fff", "#fff", "#d52b1e") + "<path fill=\"#d52b1e\" d=\"M15 5l4 6-3 0 0 4h-2v-4h-3z\"/>",
	GB: "<path fill=\"#012169\" d=\"M0 0h30v20H0z\"/><path stroke=\"#fff\" stroke-width=\"4\" d=\"M0 0l30 20M30 0L0 20\"/><path stroke=\"#c8102e\" stroke-width=\"1.6\" d=\"M0 0l30 20M30 0L0 20\"/><path fill=\"#fff\" d=\"M12 0h6v20h-6zM0 7h30v6H0z\"/><path fill=\"#c8102e\" d=\"M13.2 0h3.6v20h-3.6zM0 8.2h30v3.6H0z\"/>",
	AU: "<path fill=\"#012169\" d=\"M0 0h30v20H0z\"/><path stroke=\"#fff\" stroke-width=\"2.4\" d=\"M0 0l15 10M15 0L0 10M7.5 0v10M0 5h15\"/><path stroke=\"#c8102e\" stroke-width=\"1.2\" d=\"M7.5 0v10M0 5h15\"/>" + star(7.5, 15.5, 2.4, "#fff") + star(23, 4, 1.6, "#fff") + star(23, 16, 1.6, "#fff") + star(19, 9.5, 1.6, "#fff") + star(27, 8, 1.6, "#fff"),
	CN: "<path fill=\"#de2910\" d=\"M0 0h30v20H0z\"/>" + star(6, 6, 3.4, "#ffde00") + star(12, 3, 1.2, "#ffde00") + star(14, 6, 1.2, "#ffde00") + star(12, 9, 1.2, "#ffde00"),
	BH: "<path fill=\"#fff\" d=\"M0 0h30v20H0z\"/><path fill=\"#ce1126\" d=\"M8 0h22v20H8l4-2-4-2 4-2-4-2 4-2-4-2 4-2-4-2 4-2z\"/>",
	QA: "<path fill=\"#fff\" d=\"M0 0h30v20H0z\"/><path fill=\"#8a1538\" d=\"M9 0h21v20H9l4-2-4-2 4-2-4-2 4-2-4-2 4-2-4-2 4-2z\"/>",
	SA: "<path fill=\"#006c35\" d=\"M0 0h30v20H0z\"/><path fill=\"#fff\" d=\"M7 7h16v3H7zM8 13h14v1H8z\"/>",
	AE: h("#00732f", "#fff", "#111") + "<path fill=\"#f00\" d=\"M0 0h8v20H0z\"/>",
	HU: h("#ce2939", "#fff", "#477050"),
	MC: h("#ce1126", "#fff"),
	AZ: h("#00b5e2", "#ef3340", "#509e2f") + "<circle fill=\"#fff\" cx=\"14.4\" cy=\"10\" r=\"2.6\"/><circle fill=\"#ef3340\" cx=\"15.4\" cy=\"10\" r=\"2.1\"/>",
	SG: h("#ed2939", "#fff") + "<circle fill=\"#fff\" cx=\"6.5\" cy=\"5\" r=\"3\"/><circle fill=\"#ed2939\" cx=\"7.8\" cy=\"5\" r=\"2.6\"/>"
};
const flag$1 = (code) => art$1[code] ? `<svg class="h-flag" viewBox="0 0 30 20" role="img" aria-label="${names.of(code) ?? code}">${art$1[code]}</svg>` : `<span class="h-flag h-code">${code}</span>`;
const list = "AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS YE ZA ZM ZW HK PR".split(" ");
const countries = list.map((x) => names.of(x)).sort();
const codes = new Map(list.map((x) => [names.of(x), x]));
const codeOf = (country) => codes.get(country) ?? "??";
/** Where each circuit is. */
const placeOf = (id) => id.startsWith("k") ? {
	k1: "GB",
	k2: "AE",
	k3: "IT",
	k4: "CH"
}[id] : id.slice(0, 2).toUpperCase();
// src/career/record.ts
var record_exports = /* @__PURE__ */ __exportAll({
	holdsSeat: () => holdsSeat,
	market: () => market$1,
	performance: () => performance$1,
	perks: () => perks,
	recognition: () => recognition$1,
	roundCode: () => roundCode,
	scored: () => scored,
	statistics: () => statistics$1
});
const one = (x) => Math.round(x * 10) / 10;
const mean = (list) => list.length ? one(list.reduce((a, b) => a + b, 0) / list.length) : 0;
/** Older reports have no distance: assume the usual length for the category, half of it after a retirement. */
const usualKm = [
	1.2,
	4.6,
	5,
	5,
	5.2
];
const driven = (c, r) => r.laps ?? Math.round(laps({
	...c,
	tier: r.tier
}) * (r.dnf ? .5 : 1));
/** Everything a weekend added to the championship. */
const scored = (r) => r.points + (r.sprintScore ?? 0);
function statistics$1(c) {
	const h = c.history, done = h.filter((r) => !r.dnf);
	const teamTitles = c.archive.filter((a) => {
		if (a.teamTitle !== void 0) return a.teamTitle;
		const sums = /* @__PURE__ */ new Map();
		for (const r of h) if (r.season === a.year && r.tier === a.tier) r.results.forEach((x, i) => {
			if (!x.dnf) sums.set(x.id >> 1, (sums.get(x.id >> 1) ?? 0) + (points[i] ?? 0));
		});
		const own = sums.get(a.team) ?? 0;
		return own > 0 && [...sums.values()].every((v) => v <= own);
	}).length;
	return {
		championships: c.champions.length,
		teamTitles,
		poles: h.filter((r) => r.grid === 1).length,
		points: h.reduce((a, r) => a + scored(r), 0),
		wins: done.filter((r) => r.place === 1).length,
		podiums: done.filter((r) => r.place <= 3).length,
		averageFinish: mean(done.map((r) => r.place)),
		averageGrid: mean(h.filter((r) => r.grid > 0).map((r) => r.grid)),
		kilometres: Math.round(h.reduce((a, r) => a + (r.km ?? driven(c, r) * usualKm[r.tier]), 0)),
		fastestLaps: h.filter((r) => r.fast).length,
		laps: h.reduce((a, r) => a + driven(c, r), 0),
		teams: new Set([...h, c].map((r) => (r.tier ? "formula" : "kart") + r.team)).size
	};
}
const three = {
	GB: "GBR",
	AE: "UAE",
	IT: "ITA",
	CH: "SUI",
	DE: "GER",
	AT: "AUT",
	BH: "BHR",
	ES: "ESP",
	HU: "HUN",
	BE: "BEL",
	AU: "AUS",
	NL: "NED",
	CN: "CHN",
	US: "USA",
	MC: "MCO",
	CA: "CAN",
	AZ: "AZE",
	SG: "SGP",
	MX: "MEX",
	BR: "BRA",
	QA: "QAT",
	JP: "JPN",
	SA: "KSA"
};
/** Countries with several circuits keep the national code for the main one. */
const local = {
	"it-1914": "MUG",
	"it-1953": "IMO",
	"us-2022": "MIA",
	"us-2023": "LVG",
	"es-2026": "MAD"
};
const roundCode = (track) => local[track] ?? three[placeOf(track)] ?? placeOf(track);
function performance$1(c) {
	const mine = me(c), current = rating(c, mine).overall;
	const field = gridList(c).filter((i) => i !== mine).map((i) => rating(c, i).overall).sort((a, b) => b - a);
	const first = c.history.findIndex((r) => r.season === c.season && r.tier === c.tier);
	const base = first < 0 ? current : rating({
		...c,
		history: c.history.slice(0, first)
	}, mine).overall;
	const target = clamp$1(clamp$1(field[clamp$1(c.deal.target, 1, field.length) - 1], base + 1, base + 5), 60, 99);
	const season = [];
	c.history.forEach((r, i) => {
		if (r.season !== c.season || r.tier !== c.tier) return;
		const round = calendars[c.tier].indexOf(r.track);
		season.push({
			round: round + 1,
			track: r.track,
			code: roundCode(r.track),
			nation: placeOf(r.track),
			rating: rating({
				...c,
				history: c.history.slice(0, i + 1)
			}, mine).overall
		});
	});
	return {
		target,
		retain: Math.max(50, target - 7),
		current,
		points: season
	};
}
const holdsSeat = (c) => {
	const p = performance$1(c);
	return p.current >= p.retain;
};
function market$1(c) {
	const table = order(c), n = count(c);
	return gridList(c).map((id) => {
		const r = rating(c, id);
		return {
			id,
			acclaim: Math.round(clamp$1((r.experience - 60) * .35 + (r.overall - 62) * .35 + c.wins[id] * 1.5 + c.podiums[id] * .4 + (c.round ? (1 - table.indexOf(id) / n) * 5 : 0), 1, 30)),
			value: Math.round(9e3 * (1 + .6 * c.tier) * Math.pow(1.09, r.overall - 70) / 10) * 10,
			rating: r.overall
		};
	}).sort((a, b) => b.acclaim - a.acclaim || b.rating - a.rating || a.id - b.id);
}
/** What the team does for whoever it backs. Each line is a rule the game applies, see share() in state.ts. */
const perks = [
	{
		name: "2 upgrades at once",
		at: 35
	},
	{
		name: "Rushed parts 15% cheaper",
		at: 40
	},
	{
		name: "5% more resource points",
		at: 45
	},
	{
		name: "3 upgrades at once",
		at: 50
	},
	{
		name: "New parts fail a third less often",
		at: 55
	},
	{
		name: "Upgrades 10% cheaper",
		at: 60
	},
	{
		name: "10% more resource points",
		at: 65
	}
];
/** How the team divides its attention between its two drivers, in percent. */
function recognition$1(c) {
	const mine = me(c), runs = c.history.filter((r) => r.season === c.season && r.tier === c.tier && r.team === c.team);
	const ahead = runs.reduce((a, r) => a + Math.sign(r.results.findIndex((x) => x.id === mine + 1) - r.place + 1), 0);
	const years = c.archive.filter((a) => a.team === c.team && !a.tier === !c.tier).length;
	const parts = [
		{
			name: "Contract role",
			value: [
				4,
				0,
				-4
			][c.deal.role]
		},
		{
			name: "Results against your teammate",
			value: one(runs.length ? ahead / runs.length * 6 : 0)
		},
		{
			name: "Team trust",
			value: one((c.trust - 50) * .12)
		},
		{
			name: "Seasons with the team",
			value: Math.min(4.5, years * 1.5)
		}
	];
	const bonus = one(parts.reduce((a, p) => a + p.value, 0));
	const you = Math.round(clamp$1(50 + clamp$1(rating(c, mine).overall - rating(c, mine + 1).overall, -14, 14) + bonus, 15, 85));
	return {
		you,
		mate: 100 - you,
		bonus,
		parts,
		perks: perks.map((p) => ({
			...p,
			open: you >= p.at
		}))
	};
}
// src/career/state.ts
var state_exports = /* @__PURE__ */ __exportAll({
	OFFER: () => 50,
	accolades: () => accolades$1,
	afterRace: () => afterRace,
	age: () => age,
	aim: () => aim,
	askChance: () => askChance,
	askNotes: () => askNotes,
	asks: () => asks,
	award: () => award,
	boost: () => boost,
	build: () => build,
	calendars: () => calendars,
	canMeet: () => canMeet,
	challenge: () => challenge,
	clamp: () => clamp$1,
	classes: () => classes,
	classify: () => classify,
	classifySprint: () => classifySprint,
	colors: () => colors,
	confidence: () => confidence,
	contract: () => contract$1,
	contractGoals: () => contractGoals,
	cost: () => cost,
	count: () => count,
	decide: () => decide,
	defaultAssists: () => defaultAssists,
	defaultLook: () => defaultLook,
	departments: () => departments,
	distances: () => distances,
	driverAt: () => driverAt,
	driverLook: () => driverLook,
	drivers: () => drivers$1,
	eventId: () => eventId,
	facilityCost: () => facilityCost,
	facilityMax: () => 3,
	failRisk: () => failRisk,
	finishPractice: () => finishPractice,
	firstFame: () => firstFame,
	fixedNoise: () => fixedNoise,
	goals: () => goals,
	golds: () => golds,
	grades: () => grades,
	gridList: () => gridList,
	incidentCost: () => incidentCost,
	incidents: () => incidents,
	interest: () => interest$1,
	isSprint: () => isSprint,
	kartTeams: () => kartTeams,
	laps: () => laps,
	levelOf: () => levelOf,
	levels: () => levels,
	lookOf: () => lookOf,
	me: () => me,
	meet: () => meet,
	nameIn: () => nameIn,
	nameOf: () => nameOf,
	nations: () => nations,
	negotiate: () => negotiate,
	news: () => news$1,
	nextTier: () => nextTier,
	noise: () => noise,
	numberOf: () => numberOf,
	objectives: () => objectives,
	offers: () => offers,
	order: () => order,
	own: () => own,
	parts: () => parts,
	pay: () => pay,
	perf: () => perf,
	perkText: () => perkText,
	pickRival: () => pickRival,
	place: () => place,
	points: () => points,
	post: () => post,
	power: () => power,
	programmeRp: () => programmeRp,
	programmes: () => programmes,
	programmesFor: () => programmesFor,
	promoted: () => promoted,
	raceRp: () => raceRp,
	rain: () => rain,
	rating: () => rating,
	renown: () => renown,
	repairCost: () => repairCost,
	research: () => research,
	review: () => review,
	rivalGrowth: () => rivalGrowth,
	rivalTarget: () => 10,
	roleNotes: () => roleNotes,
	roles: () => roles,
	rpShare: () => rpShare,
	rumour: () => rumour,
	rush: () => rush,
	rushCost: () => rushCost,
	seasonEnd: () => seasonEnd,
	series: () => series,
	sessionsFor: () => sessionsFor,
	sessionsLeft: () => sessionsLeft,
	share: () => share,
	shuffle: () => shuffle,
	sign: () => sign,
	slots: () => slots,
	specialists: () => specialists,
	sprintPoints: () => sprintPoints,
	sprintRounds: () => sprintRounds,
	start: () => start,
	suitor: () => suitor,
	target: () => target,
	taskText: () => taskText,
	teamName: () => teamName,
	teamPaint: () => teamPaint,
	teamPlace: () => teamPlace,
	teamRating: () => teamRating,
	teams: () => teams$1,
	techById: () => techById,
	techCost: () => techCost,
	techFor: () => techFor,
	techState: () => techState,
	techTree: () => techTree,
	terms: () => terms$1,
	tracks: () => tracks,
	upgrade: () => upgrade,
	venue: () => venue,
	visit: () => visit,
	weekendFx: () => weekendFx,
	weekendNotes: () => weekendNotes,
	wire: () => wire
});
const classes = [
	"Karting",
	"F4",
	"F3",
	"F2",
	"F1"
];
const series = [
	"Kart Club Cup",
	"F4 European Series",
	"F3 International",
	"F2 Grand Prix Series",
	"F1 World Championship"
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
		"jp-1962",
		"bh-2002",
		"sa-2021",
		"us-2022",
		"ca-1978",
		"mc-1929",
		"es-1991",
		"at-1969",
		"gb-1948",
		"be-1925",
		"hu-1986",
		"nl-1948",
		"it-1922",
		"es-2026",
		"az-2016",
		"sg-2008",
		"us-2012",
		"mx-1962",
		"br-1940",
		"us-2023",
		"qa-2004",
		"ae-2009"
	]
];
const tracks = {
	k1: "Pine Grove",
	k2: "Dune Park",
	k3: "Riva Kart Club",
	k4: "Lake Arden",
	"it-1914": "Mugello",
	"de-1932": "Hockenheim",
	"it-1953": "Imola",
	"at-1969": "Spielberg",
	"it-1922": "Monza",
	"bh-2002": "Sakhir",
	"es-1991": "Barcelona",
	"gb-1948": "Silverstone",
	"hu-1986": "Hungaroring",
	"be-1925": "Spa",
	"au-1953": "Melbourne",
	"nl-1948": "Zandvoort",
	"ae-2009": "Yas Marina",
	"cn-2004": "Shanghai",
	"us-2022": "Miami",
	"mc-1929": "Monaco",
	"ca-1978": "Montréal",
	"az-2016": "Baku",
	"sg-2008": "Singapore",
	"us-2012": "Austin",
	"mx-1962": "Mexico City",
	"br-1940": "Interlagos",
	"qa-2004": "Lusail",
	"jp-1962": "Suzuka",
	"sa-2021": "Jeddah",
	"es-2026": "Madrid",
	"us-2023": "Las Vegas"
};
const colors = [
	"#19c9ac",
	"#e44641",
	"#427ffa",
	"#fd9a22",
	"#ad85fa",
	"#bed435",
	"#e65898",
	"#b5d9ee",
	"#21705c",
	"#f8dc4d",
	"#c9ced6"
];
const teams$1 = [
	"Harbour",
	"Veloce",
	"Nordwerk",
	"Ember",
	"Lynx",
	"Vertex",
	"Orchid",
	"Glacier",
	"Emerald",
	"Solstice",
	"Meridian"
];
/** Unofficial kart entries (fan liveries). The index matches the contract team. */
const kartTeams = [
	{
		name: "Tony Kart Racing Team",
		mark: "TONY KART",
		sponsor: "Castrol",
		partner: "OMP",
		paint: "#10b56b",
		trim: "#eb2639"
	},
	{
		name: "Birel ART Racing",
		mark: "BIREL ART",
		sponsor: "MOTUL",
		partner: "NGK",
		paint: "#f33137",
		trim: "#ffbb13"
	},
	{
		name: "Kart Republic",
		mark: "KR",
		sponsor: "Red Bull",
		partner: "PUMA",
		paint: "#2154db",
		trim: "#ffcc13"
	},
	{
		name: "CRG Racing Team",
		mark: "CRG",
		sponsor: "Brembo",
		partner: "Sparco",
		paint: "#ff7516",
		trim: "#fb3417"
	},
	{
		name: "Sodikart Racing Team",
		mark: "SODI",
		sponsor: "Michelin",
		partner: "elf",
		paint: "#9144dc",
		trim: "#ff941b"
	}
];
const teamName = (tier, i) => (tier === 0 ? kartTeams[i]?.name : void 0) ?? teams$1[i];
const teamPaint = (tier, i) => (tier === 0 ? kartTeams[i]?.paint : void 0) ?? colors[i];
const defaultLook = () => ({
	face: 0,
	skin: 2,
	eyes: 0,
	hair: 1,
	hairColour: 1,
	brows: 1,
	beard: 0,
	headwear: 0,
	helmet: 0,
	paint: [
		"",
		"",
		""
	],
	visor: 0,
	gloves: 0,
	number: 27
});
const drivers$1 = [
	"I. Park",
	"R. Costa",
	"M. Tanaka",
	"A. Torres",
	"L. Müller",
	"Y. Haddad",
	"P. Vidal",
	"N. Singh",
	"C. Rossi",
	"T. Evans",
	"J. Santos",
	"A. Rahman",
	"S. Martin",
	"J. de Vries",
	"B. Chan",
	"R. Laurent",
	"K. Smith",
	"E. Díaz",
	"L. Jensen",
	"O. Mensah",
	"D. Novak",
	"H. Berg",
	"F. Moreau",
	"K. Hayashi",
	"V. Sokolov",
	"G. Almeida",
	"B. Okafor",
	"W. Lindqvist",
	"S. Kowalski",
	"D. O’Brien",
	"M. Rinaldi",
	"C. Herrera",
	"Z. Kaya",
	"J. Whitlock",
	"T. Vermeer",
	"E. Ndiaye"
];
/** Country of each driver above. */
const nations = "KR CR JP AR DE LB PT IN IT GB BR BD AT NL HK FR GB CO DK GH CZ NO FR JP UA BR NG SE PL IE IT MX TR US NL SN".split(" ");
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
const parts = [
	"Power unit",
	"Chassis",
	"Brakes",
	"Durability"
];
const clamp$1 = (x, a = 0, b = 100) => Math.min(b, Math.max(a, x));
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
const zeros = () => Array(22).fill(0);
const defaultAssists = () => ({
	steer: true,
	brake: false,
	traction: true,
	line: 1,
	aero: false,
	energy: false,
	flashbacks: 3
});
const modern = (level) => ({
	v: 2,
	ai: [
		25,
		55,
		80,
		100
	][level] ?? 55,
	distance: 0,
	assists: defaultAssists(),
	rp: 0,
	tech: [],
	jobs: [],
	practice: {},
	sprinted: false,
	rival: {
		id: -1,
		you: 0,
		them: 0,
		rounds: 0
	},
	rivalsBeaten: 0,
	sprintNote: ""
});
const seated = (tier) => zeros().map((_, i) => (i + tier * 3) % 22);
const latest = (tier) => ({
	v: 4,
	look: defaultLook(),
	seats: seated(tier),
	met: [],
	metRound: -1,
	talks: {},
	visit: void 0,
	perk: [
		0,
		0,
		0,
		0
	],
	fac: [
		0,
		0,
		0,
		0
	],
	sessions: 0,
	badges: [],
	built: 0,
	inbox: [],
	wire: [],
	moves: [],
	shift: 0,
	rules: 0
});
/** Bring a save from before the 2026 rules up to date. Returns true when a paused race can no longer resume. */
function upgrade(c) {
	if (c.v === 4) return false;
	if (c.v === 3) {
		c.v = 4;
		c.look = defaultLook();
		return false;
	}
	const lost = c.v === 2 ? false : modernise(c);
	const base = c.history.length + 2 * c.tier, event = base % 8;
	Object.assign(c, latest(c.tier));
	c.shift = c.decision >= 0 ? (event - base % incidents.length + incidents.length) % incidents.length : 0;
	c.sessions = Math.min(2, Object.keys(c.practice).length);
	c.built = c.tech.length;
	c.fame = firstFame(c);
	sign(c);
	award(c);
	c.inbox = [];
	return lost;
}
function modernise(c) {
	const old = c.parts?.reduce((a, b) => a + b, 0) ?? 0;
	const assist = c.assist;
	Object.assign(c, modern(c.level));
	c.assists.steer = assist;
	c.rp = old * 400;
	for (const list of [
		c.stats,
		c.wins,
		c.podiums,
		c.best
	]) while (list.length < 22) list.push(0);
	c.round = Math.min(c.round, calendars[c.tier].length);
	if (c.grid > count(c)) c.grid = count(c);
	c.active = false;
	pickRival(c);
	return true;
}
function start(name, nation, team, level) {
	const c = {
		...modern(level),
		...latest(0),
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
	c.fame = firstFame(c);
	sign(c);
	c.rival.id = me(c) + 1;
	return c;
}
const count = (c) => [
	10,
	12,
	16,
	20,
	22
][c.tier];
const me = (c) => c.team * 2;
const driverAt = (c, i) => c.seats[i];
const nameOf = (c, i) => i === me(c) ? c.name : c.guests?.[i]?.name ?? drivers$1[c.seats[i]];
/** The look of whoever sits in car i. AI drivers get a fixed one from their driver index. */
function lookOf(c, i) {
	if (i === me(c)) return c.look;
	if (c.guests?.[i]) return c.guests[i].look;
	return driverLook(c.seats[i]);
}
function driverLook(k) {
	const pick = (salt, n) => Math.floor(fixedNoise(k * 3.31 + salt) * n) % n;
	return {
		face: pick(1, 6),
		skin: pick(2, 8),
		eyes: pick(3, 5),
		hair: pick(4, 8),
		hairColour: pick(5, 7),
		brows: pick(6, 3),
		beard: pick(7, 9) < 5 ? 0 : pick(8, 5),
		headwear: pick(9, 3) === 0 ? 1 : 0,
		helmet: pick(10, 8),
		paint: [
			"",
			"",
			""
		],
		visor: pick(11, 5),
		gloves: 0,
		number: 11 + k
	};
}
/** Racing number on car i. The player and guests choose theirs; nobody else may share it. */
function numberOf(c, i) {
	if (i === me(c) || c.guests?.[i]) return lookOf(c, i).number;
	const own = driverLook(c.seats[i]).number;
	return [c.look.number, ...Object.values(c.guests ?? {}).map((g) => g.look.number)].includes(own) ? own + 40 : own;
}
/** Names as they were on the day, since drivers change teams. */
const nameIn = (c, r, i) => i === r.team * 2 ? c.name : drivers$1[r.seats?.[i] ?? (i + r.tier * 3) % 22];
const venue = (c) => calendars[c.tier][c.round];
const distances = [
	"Short",
	"Medium",
	"Long"
];
const laps = (c, sprint = false) => {
	const base = [
		5,
		3,
		4,
		5,
		5
	][c.tier] * [
		1,
		1.6,
		2.6
	][c.distance ?? 0];
	return Math.max(2, Math.round(sprint ? base * .5 : base));
};
const levelOf = (c) => 1 + Math.floor(Math.sqrt(c.xp / 125));
const gridList = (c) => Array.from({ length: count(c) }, (_, i) => i);
const order = (c) => gridList(c).sort((a, b) => c.stats[b] - c.stats[a] || c.wins[b] - c.wins[a] || c.podiums[b] - c.podiums[a] || (c.best[a] || 99) - (c.best[b] || 99) || a - b);
const place = (c) => order(c).indexOf(me(c)) + 1;
const seasonEnd = (c) => c.round === calendars[c.tier].length;
const promoted = (c) => seasonEnd(c) && place(c) <= goals[c.tier] && c.trust >= 30 && c.licence < 10 && c.drop < count(c) - 1 && c.stats[me(c)] > 0;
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
	2,
	8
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
	.036,
	-.012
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
	380,
	1200
][i];
const cost = (c, i) => 600 * (1 + c.parts[i]) * (1 + .35 * c.tier);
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
	],
	[
		"Another team’s manager is on your flight.",
		"Change seats and talk · +8 interest from them, −3 trust",
		"Keep your headphones on · +5 trust"
	],
	[
		"The factory offers to work through the weekend.",
		"Pay the overtime · −400 cr, +90 RP",
		"Send everyone home · +4 trust"
	],
	[
		"Your rival tells the press you got lucky.",
		"Answer back · rivalry points count double",
		"Let it go · +3 reputation"
	],
	[
		"A karting school asks for a morning of your time.",
		"Go along · +6 reputation, one less practice session",
		"Stay in the simulator · +80 XP"
	]
];
/** What the first answer costs, by question. */
const incidentCost = (id) => ({
	0: 250,
	6: 350,
	9: 400
})[id] ?? 0;
const eventId = (c) => (c.history.length + 2 * c.tier + c.shift) % incidents.length;
/** The team behind the seat on the plane: the keenest one that is not yours. */
const suitor = (c) => teams$1.slice(0, count(c) / 2).map((_, i) => i).filter((i) => i !== c.team).sort((a, b) => c.fame[b] - c.fame[a])[0];
function decide(c, pick) {
	if (c.decision !== -1 || seasonEnd(c)) return;
	const id = eventId(c);
	if (!pick && c.cash < incidentCost(id)) return;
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
			if (pick) renown(c, 5);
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
		case 7:
			if (pick) c.bond += 4;
			break;
		case 8:
			if (pick) c.trust += 5;
			else {
				c.fame[suitor(c)] = clamp$1(c.fame[suitor(c)] + 8);
				c.trust -= 3;
			}
			break;
		case 9:
			if (pick) c.trust += 4;
			else {
				c.cash -= 400;
				c.rp += 90;
			}
			break;
		case 10:
			if (pick) renown(c, 3);
			break;
		case 11: if (pick) c.xp += 80;
		else {
			renown(c, 6);
			c.sessions++;
		}
	}
	c.trust = clamp$1(c.trust);
	c.bond = clamp$1(c.bond);
	c.rep = clamp$1(c.rep);
}
/** Teams ready to sign you for next season, keenest first. There are always at least two. */
function offers(c) {
	const size = [
		5,
		6,
		8,
		10,
		11
	][nextTier(c)];
	const keen = teams$1.slice(0, size).map((_, i) => i).sort((a, b) => interest$1(c, b) - interest$1(c, a)).filter((i) => !!c.talks[i] || (own(c, i) ? c.trust >= 35 && c.deal.review !== 3 && holdsSeat(c) : interest$1(c, i) >= 50));
	for (const i of [
		0,
		3,
		6,
		4,
		1
	]) if (keen.length < 2 && i < size && !own(c, i) && !keen.includes(i)) keen.push(i);
	return keen;
}
function contract$1(c, team) {
	if (!seasonEnd(c) || !offers(c).includes(team)) return;
	const tier = nextTier(c), moved = !own(c, team), karting = !c.tier && tier > 0;
	for (const j of c.jobs) c.rp += techCost(c, techById.get(j.id));
	const seats = shuffle(c, team, tier);
	if (tier !== c.tier) {
		c.parts = [
			0,
			0,
			0,
			0
		];
		c.tech = [];
		c.jobs = [];
		c.wear = 0;
		c.cash += 1800;
		c.perk = [
			0,
			0,
			0,
			0
		];
	}
	const talks = c.talks, met = c.met, deal = terms$1(c, team, tier);
	if (moved) {
		c.fac = [
			0,
			0,
			0,
			0
		];
		if (!karting) c.fame[c.team] = clamp$1(c.trust - 8);
		c.trust = Math.round(clamp$1(44 + c.rep * .22));
		c.bond = 48;
	} else c.trust = clamp$1(c.trust + 12);
	if (tier === c.tier) {
		const kept = c.tech.length;
		c.tech = c.tech.filter((id) => techById.get(id).col <= (moved ? 0 : 1));
		c.jobs = [];
		c.rp = Math.min(c.rp, 1500);
		c.rules = kept - c.tech.length;
	} else c.rules = 0;
	c.team = team;
	c.tier = tier;
	c.seats = seats;
	c.season++;
	c.round = 0;
	c.stats = zeros();
	c.wins = zeros();
	c.podiums = zeros();
	c.best = zeros();
	c.practice = {};
	c.sessions = 0;
	c.sprinted = false;
	c.metRound = -1;
	c.talks = talks;
	c.met = met;
	sign(c);
	Object.assign(c.deal, deal);
	c.tyre = rain(c) ? 2 : 0;
	pickRival(c);
	visit(c);
	wire(c, "Contract", c.name + (moved ? " joins " : " stays with ") + teamName(c.tier, team), roles[c.deal.role] + ", target P" + c.deal.target + ".");
	if (c.rules) wire(c, "Regulations", "New rules reset " + c.rules + " upgrades", "Every team redevelops its advanced parts. Up to 1,500 RP carries over.");
	for (const [title, body] of c.moves) wire(c, "Transfer", title, body);
	award(c);
}
function classify(c, rows, hits, damage) {
	if (!c.active || seasonEnd(c)) return;
	const player = me(c), r = rows.find((a) => a.id === player);
	const p = rows.indexOf(r) + 1, mate = rows.findIndex((a) => a.id === player + 1) + 1;
	const good = !r.dnf && p <= aim(c), clean = !hits && !r.penalty && !r.dnf;
	const score = r.dnf ? 0 : points[p - 1] || 0;
	const oldXp = c.xp;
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
	c.wear = clamp$1(c.wear + Math.ceil((damage * .6 + 3) * (1 - perf(c).tough * .12)));
	c.trust += Math.round(((good ? 6 : -3) + (clean ? 3 : 0) - Math.min(6, hits * 2) - (r.dnf ? 5 : 0) - Math.floor(r.penalty / 5)) * clamp$1(10 / calendars[c.tier].length, .5, 1));
	c.bond += clean ? 3 : -2;
	c.rep += r.dnf ? -5 : (p <= 3 ? 6 : p <= mate ? 3 : -1) - Math.floor(r.penalty / 5);
	c.cash += Math.max(0, Math.round((c.deal.pay * (r.dnf ? .25 : 1) + score * 27 - hits * 80 - r.penalty * 15) * (1 + c.tier * .22)));
	c.xp += r.dnf ? 25 : 110 + score * 6 + (clean ? 65 : 0);
	if (eventId(c) === 3) {
		if (!c.decision) c.trust += clean ? 8 : -6;
		else if (p <= 3 && !r.dnf) c.cash += 900;
		else c.rep -= 3;
	}
	if (eventId(c) === 7 && !c.decision) c.rep += p < mate && !r.dnf ? 6 : -6;
	const rpWon = raceRp(c, score, clean);
	c.rp += rpWon;
	const duel = scoreRival(c, rows, notes);
	c.licence = clamp$1(c.licence + (clean ? -2 : Math.ceil(r.penalty / 5)), 0, 12);
	c.drop = c.licence >= 6 ? 3 : 0;
	if (c.licence >= 12) {
		c.drop = count(c) - 1;
		c.licence = 6;
		notes.push("Licence review · start next race at the back");
	} else if (c.drop) notes.push("Three-place grid penalty next round");
	c.trust = clamp$1(c.trust);
	c.bond = clamp$1(c.bond);
	c.rep = clamp$1(c.rep);
	notes.push(good ? "Team target met" : "Team target missed", clean ? "Clean race" : hits + (hits === 1 ? " contact" : " contacts"));
	c.history.push({
		season: c.season,
		tier: c.tier,
		team: c.team,
		track: venue(c),
		grid: c.grid,
		place: p,
		points: score,
		sprintScore: c.sprintGot ?? 0,
		hits,
		penalty: r.penalty,
		dnf: r.dnf,
		trust: c.trust - oldTrust,
		cash: c.cash - oldCash,
		results: rows,
		note: notes.join(" · "),
		bonus,
		rp: rpWon,
		xp: c.xp - oldXp,
		rival: duel,
		seats: c.seats.slice(),
		wet: rain(c),
		fast: !r.dnf && r.best > 0 && rows.every((a) => !a.best || a.best >= r.best),
		golds: golds(c)
	});
	c.practice = {};
	afterRace(c, c.history[c.history.length - 1]);
	c.round++;
	c.shift = 0;
	c.sessions = 0;
	finishJobs(c, notes);
	c.history[c.history.length - 1].note = notes.join(" · ");
	c.sprinted = false;
	c.sprintNote = "";
	c.sprintGot = 0;
	c.active = false;
	c.grid = 0;
	c.decision = -1;
	c.brief = "";
	c.tyre = rain(c) ? 2 : 0;
	if (seasonEnd(c)) {
		const sums = teams$1.map((_, i) => (c.stats[i * 2] ?? 0) + (c.stats[i * 2 + 1] ?? 0));
		c.archive.push({
			year: c.season,
			tier: c.tier,
			team: c.team,
			place: place(c),
			points: c.stats[player],
			teamTitle: sums[c.team] > 0 && sums[c.team] === Math.max(...sums)
		});
		if (place(c) === 1 && c.stats[player] > 0) {
			c.champions.push(classes[c.tier]);
			c.champion ||= c.tier === 4;
		}
	}
	review(c);
	award(c);
	visit(c);
}
/** The player's part of the team's attention, 15 to 85. It opens the perks listed in record.ts. */
const share = (c) => recognition$1(c).you;
const slots = (c) => {
	const s = share(c);
	return s >= 50 ? 3 : s >= 35 ? 2 : 1;
};
/** Resource points for a race: the result, a clean run, and more for teams further down the standings. */
function raceRp(c, score, clean) {
	return Math.round((90 + score * 11 + (clean ? 45 : 0) + 7 * (teamPlace(c) - 1)) * rpShare(c) * (share(c) >= 65 ? 1.1 : share(c) >= 45 ? 1.05 : 1));
}
function teamPlace(c, team = c.team) {
	const sum = (i) => c.stats[i * 2] + c.stats[i * 2 + 1];
	return 1 + teams$1.slice(0, count(c) / 2).filter((_, i) => sum(i) > sum(team)).length;
}
/** Sprint weekends: a half-distance race before the Grand Prix, points for the top eight. */
const sprintRounds = {
	3: [
		"bh-2002",
		"at-1969",
		"be-1925",
		"it-1922"
	],
	4: [
		"cn-2004",
		"us-2022",
		"ca-1978",
		"gb-1948",
		"nl-1948",
		"sg-2008"
	]
};
const isSprint = (c) => !seasonEnd(c) && !!sprintRounds[c.tier]?.includes(venue(c));
const sprintPoints = [
	8,
	7,
	6,
	5,
	4,
	3,
	2,
	1
];
const programmes = [
	{
		id: "track",
		name: "Track acclimatisation",
		brief: "Learn the racing line",
		how: "Drive through the gates at each apex, at a good pace",
		from: 0
	},
	{
		id: "tyre",
		name: "Tyre management",
		brief: "Keep the tyres alive at race pace",
		how: "Stay under the wear target for two laps",
		from: 0
	},
	{
		id: "quali",
		name: "Qualifying pace",
		brief: "Set a time worthy of the front rows",
		how: "Beat the target lap time",
		from: 0
	},
	{
		id: "energy",
		name: "Energy management",
		brief: "Harvest and deploy the battery",
		how: "Finish the lap fast with charge to spare",
		from: 3
	},
	{
		id: "race",
		name: "Race strategy",
		brief: "Prove a consistent long run",
		how: "Hold the average pace over three laps",
		from: 1
	}
];
const programmesFor = (c) => programmes.filter((p) => c.tier >= p.from);
const grades = [
	"Not run",
	"Bronze",
	"Silver",
	"Gold"
];
/** Resource points for a grade. Repeating a programme only pays the improvement. */
const programmeRp = (c, grade) => Math.round([
	0,
	20,
	40,
	65
][grade] * (1 + c.tier * .12));
function finishPractice(c, id, grade) {
	c.sessions++;
	const before = c.practice[id] ?? 0;
	if (grade <= before) return 0;
	const won = programmeRp(c, grade) - programmeRp(c, before);
	c.practice[id] = grade;
	c.rp += won;
	c.xp += 12 * (grade - before);
	return won;
}
/** Set-up confidence from practice: up to 1.2% more grip for the weekend. */
const confidence = (c) => clamp$1(Object.values(c.practice).reduce((a, g) => a + (g ?? 0), 0) / (3 * sessionsFor(c)), 0, 1);
const departments = [
	"Aerodynamics",
	"Chassis",
	"Power unit",
	"Durability"
];
const T = (id, dept, col, row, name, note, needs, rp, rounds, fx, from = 0) => ({
	id,
	dept,
	col,
	row,
	name,
	note,
	needs,
	rp,
	rounds,
	fx,
	from
});
/** Four departments, six upgrades each. col is the depth in the tree, row the branch. */
const techTree = [
	T("a1", 0, 0, 0, "Bodywork seals", "Cleaner airflow round the nose", [], 180, 1, { aero: .8 }),
	T("a2", 0, 1, 0, "Front wing profile", "More front downforce", ["a1"], 320, 1, { aero: 1.2 }, 1),
	T("a3", 0, 1, 1, "Low-drag bodywork", "Higher top speed", ["a1"], 300, 1, { drag: 1.1 }),
	T("a4", 0, 2, 0, "Floor edge", "Large downforce gain", ["a2"], 560, 2, { aero: 1.9 }, 1),
	T("a5", 0, 2, 1, "Active aero actuators", "Less drag in straight mode", ["a3"], 540, 2, { drag: 1.7 }, 1),
	T("a6", 0, 3, 0, "Diffuser concept", "The full aerodynamic package", ["a4", "a5"], 980, 3, {
		aero: 2.4,
		drag: .8
	}, 1),
	T("c1", 1, 0, 0, "Axle and geometry", "Sharper turn-in", [], 180, 1, { grip: .8 }),
	T("c2", 1, 1, 0, "Suspension kinematics", "More mechanical grip", ["c1"], 320, 1, { grip: 1.1 }),
	T("c3", 1, 1, 1, "Brake ducts", "Shorter braking distance", ["c1"], 300, 1, { brake: 2.2 }),
	T("c4", 1, 2, 0, "Weight saving", "Quicker everywhere", ["c2"], 560, 2, {
		grip: 1,
		power: .7
	}),
	T("c5", 1, 2, 1, "Carbon brakes", "Later braking", ["c3"], 520, 2, { brake: 3 }),
	T("c6", 1, 3, 0, "Second-spec chassis", "The full mechanical package", ["c4", "c5"], 980, 3, {
		grip: 1.9,
		brake: 1.6
	}),
	T("p1", 2, 0, 0, "Engine mapping", "Better acceleration", [], 180, 1, { power: .8 }),
	T("p2", 2, 1, 0, "Combustion upgrade", "More power", ["p1"], 340, 1, { power: 1.2 }),
	T("p3", 2, 1, 1, "Intake and exhaust", "Better top end", ["p1"], 300, 1, {
		power: .6,
		drag: .6
	}),
	T("p4", 2, 2, 0, "Turbo efficiency", "Large power gain", ["p2"], 580, 2, { power: 1.8 }),
	T("p5", 2, 2, 1, "Battery cells", "Store and recover more energy", ["p3"], 540, 2, { energy: 16 }, 3),
	T("p6", 2, 3, 0, "Second-spec power unit", "The full power unit package", ["p4"], 980, 3, {
		power: 2.2,
		energy: 8
	}),
	T("d1", 3, 0, 0, "Reinforced mounts", "Less damage in contact", [], 160, 1, { tough: .8 }),
	T("d2", 3, 1, 0, "Cooling", "Less wear between rounds", ["d1"], 280, 1, { tough: 1 }),
	T("d3", 3, 1, 1, "Tyre temperature control", "Tyres last longer", ["d1"], 300, 1, { tyre: 7 }),
	T("d4", 3, 2, 0, "Quality control", "Upgrades fail less often", ["d2"], 460, 2, { tough: .8 }),
	T("d5", 3, 2, 1, "Camber control", "Much longer tyre life", ["d3"], 520, 2, { tyre: 10 }),
	T("d6", 3, 3, 0, "Endurance package", "The full durability package", ["d4", "d5"], 860, 3, {
		tough: 1.4,
		tyre: 6
	})
];
const techById = new Map(techTree.map((t) => [t.id, t]));
const techFor = (c) => techTree.filter((t) => c.tier >= t.from);
const techCost = (c, t) => Math.round(t.rp * (.75 + .2 * c.tier) * (1 - .07 * c.fac[t.dept]) * [
	1,
	.7,
	.5
][c.perk[t.dept]] * (share(c) >= 60 ? .9 : 1) / 5) * 5;
function techState(c, t) {
	if (c.tech.includes(t.id)) return "done";
	if (c.jobs.some((j) => j.id === t.id)) return "building";
	if (t.needs.some((id) => c.tier >= techById.get(id).from && !c.tech.includes(id))) return "locked";
	return c.rp >= techCost(c, t) && c.jobs.length < slots(c) ? "ready" : "short";
}
function research(c, id) {
	const t = techById.get(id);
	if (!t || c.grid || seasonEnd(c) || techState(c, t) !== "ready") return false;
	c.rp -= techCost(c, t);
	c.jobs.push({
		id,
		ready: c.round + t.rounds,
		safe: c.perk[t.dept] === 2
	});
	c.perk[t.dept] = 0;
	return true;
}
const rushCost = (c, job) => 350 * (1 + .35 * c.tier) * Math.max(1, job.ready - c.round) * (share(c) >= 40 ? .85 : 1);
/** Pay the factory overtime: the part is tested and, if it passes, fitted for this round. Returns what happened. */
function rush(c, id) {
	const job = c.jobs.find((j) => j.id === id);
	if (!job || c.grid || seasonEnd(c) || c.cash < rushCost(c, job)) return "";
	c.cash -= Math.round(rushCost(c, job));
	const notes = [];
	deliver(c, job, notes);
	return notes[0];
}
const failRisk = (c, dept) => c.perk[dept] === 2 ? 0 : Math.max(.01, ((c.tech.includes("d4") ? .05 : .14) - .035 * c.fac[dept]) * (share(c) >= 55 ? .67 : 1));
function finishJobs(c, notes) {
	for (const job of c.jobs.filter((j) => j.ready <= c.round)) deliver(c, job, notes);
}
function deliver(c, job, notes) {
	c.jobs = c.jobs.filter((j) => j !== job);
	const t = techById.get(job.id);
	if (!job.safe && noise(c, 300 + job.id.charCodeAt(0) * 7 + job.id.charCodeAt(1)) < failRisk(c, t.dept)) {
		c.rp += Math.round(techCost(c, t) * .6);
		notes.push(t.name + " failed testing, most RP refunded");
	} else {
		c.tech.push(job.id);
		c.built++;
		notes.push(t.name + " fitted");
	}
}
/** Everything the driver's car gains from development. Values are percentages. */
function perf(c) {
	const sum = {
		power: 0,
		drag: 0,
		grip: 0,
		aero: 0,
		brake: 0,
		energy: 0,
		tyre: 0,
		tough: 0
	};
	for (const id of c.tech) {
		const fx = techById.get(id)?.fx ?? {};
		for (const k of Object.keys(fx)) sum[k] += fx[k];
	}
	return sum;
}
/** Car performance by department for every team, 0 to 100, for the comparison charts. */
function teamRating(c, team) {
	const mine = team === c.team, fx = perf(c);
	const base = 62 + power(team) * 620;
	const grow = mine ? 0 : rivalGrowth(c, team) * 520;
	const vary = (k) => (fixedNoise(team * 9 + k) - .5) * 11;
	const extra = [
		fx.aero * 2 + fx.drag * 1.4,
		fx.grip * 3 + fx.brake * .6,
		fx.power * 2.4 + fx.energy * .12,
		fx.tough * 2.4 + fx.tyre * .4
	];
	return departments.map((_, k) => Math.round(clamp$1(base + vary(k) + (mine ? extra[k] : grow), 20, 99)));
}
/** Rival teams bring upgrades through the season too, some faster than others. */
const rivalGrowth = (c, team) => .028 * (c.round / calendars[c.tier].length) * (.45 + .75 * fixedNoise(team * 31 + c.season * 17));
function fixedNoise(i) {
	const n = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return n - Math.floor(n);
}
/** Driver ratings, 60 to 99. Yours moves with your last ten results. */
function rating(c, id) {
	const tierLift = c.tier * 2.2;
	let pace, racecraft, awareness, experience;
	if (id === me(c)) {
		const runs = c.history.filter((r) => r.tier === c.tier).slice(-10);
		const n = Math.max(1, runs.length), field = count(c);
		const avg = (f) => runs.reduce((a, r) => a + f(r), 0) / n;
		pace = runs.length ? 94 - 26 * (avg((r) => r.grid) / field) : 70;
		racecraft = runs.length ? 78 + clamp$1(avg((r) => r.dnf ? -4 : r.grid - r.place) * 3, -14, 18) + (runs.some((r) => r.place === 1) ? 3 : 0) : 70;
		awareness = runs.length ? 95 - Math.min(28, avg((r) => r.hits * 5 + r.penalty * .9)) : 70;
		experience = 60 + Math.min(36, c.history.length * 1.1);
		pace += boost(c, "pace");
		racecraft += boost(c, "racecraft");
		awareness += boost(c, "awareness");
		experience += boost(c, "experience");
	} else {
		const k = c.seats[id];
		const year = c.season > 1 ? (fixedNoise(k * 5.1 + c.season * 9.7) - .5) * 4 : 0;
		const talent = 68 + tierLift + fixedNoise(k * 3.7) * 18 + power(id >> 1) * 110 + year;
		pace = talent + fixedNoise(k + .1) * 6;
		racecraft = talent + (fixedNoise(k + 7.3) - .4) * 12;
		awareness = talent + (fixedNoise(k + 13.9) - .4) * 12;
		experience = 62 + fixedNoise(k + 21.3) * 34;
	}
	const c99 = (x) => Math.round(clamp$1(x, 50, 99));
	pace = c99(pace);
	racecraft = c99(racecraft);
	awareness = c99(awareness);
	experience = c99(experience);
	return {
		pace,
		racecraft,
		awareness,
		experience,
		overall: Math.round(pace * .45 + racecraft * .25 + awareness * .15 + experience * .15)
	};
}
/** Rivalry: your teammate first, then whoever is closest in the standings. First to 10. */
function pickRival(c) {
	const list = order(c), at = list.indexOf(me(c));
	const others = [...list].sort((a, b) => Math.abs(list.indexOf(a) - at) - Math.abs(list.indexOf(b) - at));
	const near = [
		list[at - 1],
		list[at + 1],
		me(c) + 1,
		...others
	].filter((id) => id !== void 0 && id !== c.rival?.id && id !== me(c));
	c.rival = {
		id: c.round ? near[0] : me(c) + 1,
		you: 0,
		them: 0,
		rounds: 0
	};
}
function scoreRival(c, rows, notes) {
	const r = c.rival;
	const mine = rows.findIndex((x) => x.id === me(c)), theirs = rows.findIndex((x) => x.id === r.id);
	if (theirs < 0) {
		pickRival(c);
		return;
	}
	let you = 0, them = 0;
	if (mine < theirs) you += 2;
	else them += 2;
	if ((rows[mine].best || 1e9) < (rows[theirs].best || 1e9)) you += 1;
	else them += 1;
	if (eventId(c) === 10 && !c.decision) {
		you *= 2;
		them *= 2;
	}
	r.you += you;
	r.them += them;
	r.rounds++;
	const result = {
		id: r.id,
		you,
		them
	};
	if (r.you >= 10 || r.them >= 10) {
		if (r.you > r.them) {
			c.rivalsBeaten++;
			renown(c, 6);
			c.xp += 150;
			notes.push("Rivalry won against " + nameOf(c, r.id));
			post(c, "Rivalry", "You beat " + nameOf(c, r.id), r.you + " to " + r.them, "+6 reputation, +150 XP");
		} else {
			renown(c, -3);
			notes.push("Rivalry lost to " + nameOf(c, r.id));
			post(c, "Rivalry", nameOf(c, r.id) + " beat you", r.them + " to " + r.you, "−3 reputation", true);
		}
		pickRival(c);
	}
	return result;
}
/** Paddock feed, newest first, written from what actually happened. */
function news$1(c) {
	const out = [];
	const last = c.history[c.history.length - 1];
	const name = c.name;
	if (last && last.season === c.season && last.tier === c.tier) {
		const win = last.results[0], where = tracks[last.track];
		const winner = win.id === last.team * 2 ? name : nameIn(c, last, win.id);
		out.push({
			tag: "Race report",
			title: win.id === last.team * 2 ? name + " wins at " + where : winner + " takes victory at " + where,
			body: last.dnf ? name + " retired from the race." : name + " finished P" + last.place + " from P" + last.grid + " on the grid."
		});
		if (last.rival) {
			const them = nameIn(c, last, last.rival.id);
			out.push({
				tag: "Rivalry",
				title: last.rival.you > last.rival.them ? "Round to you against " + them : them + " gets the upper hand",
				body: "Points this round: " + last.rival.you + " to " + last.rival.them + "."
			});
		}
	}
	if (!seasonEnd(c)) {
		if (c.jobs.length) {
			const job = c.jobs[0], t = techById.get(job.id);
			const wait = Math.max(1, job.ready - c.round);
			out.push({
				tag: "Factory",
				title: t.name + " in production",
				body: "Due in " + wait + (wait === 1 ? " round." : " rounds.")
			});
		}
		const lead = order(c)[0];
		out.push({
			tag: "Championship",
			title: c.round ? nameOf(c, lead) + " leads the " + classes[c.tier] + " standings" : "The " + classes[c.tier] + " season starts at " + tracks[venue(c)],
			body: c.round ? c.stats[lead] + " points after " + c.round + (c.round === 1 ? " round." : " rounds.") : calendars[c.tier].length + " rounds, " + count(c) + " drivers."
		});
		if (rain(c)) out.push({
			tag: "Forecast",
			title: "Rain expected at " + tracks[venue(c)],
			body: "Wet tyres recommended."
		});
		const talk = rumour(c);
		if (talk) out.push(talk);
	}
	for (const w of c.wire.filter((x) => x.season === c.season).reverse()) out.push({
		tag: w.tag,
		title: w.title,
		body: w.body
	});
	return out;
}
function classifySprint(c, rows, hits, damage) {
	if (c.sprinted) return;
	c.sprinted = true;
	c.active = false;
	rows.forEach((row, i) => {
		if (!row.dnf) c.stats[row.id] += sprintPoints[i] ?? 0;
	});
	const at = rows.findIndex((r) => r.id === me(c)), r = rows[at];
	c.wear = clamp$1(c.wear + Math.ceil((damage * .6 + 2) * (1 - perf(c).tough * .12)));
	const won = r.dnf ? 0 : sprintPoints[at] ?? 0;
	c.sprintGot = won;
	c.rp += 20 + won * 6;
	c.xp += r.dnf ? 5 : 40 + won * 6;
	c.sprintNote = r.dnf ? "Sprint: retired" : "Sprint: P" + (at + 1) + ", " + won + (won === 1 ? " point" : " points");
	if (hits) c.trust = clamp$1(c.trust - Math.min(4, hits));
}
/**
* @license
* Copyright 2010-2026 Three.js Authors
* SPDX-License-Identifier: MIT
*/
/**
* The texture will simply repeat to infinity.
*
* @type {number}
* @constant
*/
const RepeatWrapping = 1e3;
/**
* The last pixel of the texture stretches to the edge of the mesh.
*
* @type {number}
* @constant
*/
const ClampToEdgeWrapping = 1001;
/**
* The texture will repeats to infinity, mirroring on each repeat.
*
* @type {number}
* @constant
*/
const MirroredRepeatWrapping = 1002;
/**
* Returns the weighted average of the four texture elements that are closest to the specified
* texture coordinates, and can include items wrapped or repeated from other parts of a texture,
* depending on the values of `wrapS` and `wrapT`, and on the exact mapping.
*
* @type {number}
* @constant
*/
const LinearFilter = 1006;
/**
* Chooses the two mipmaps that most closely match the size of the pixel being textured and uses
* the `LinearFilter` criterion to produce a texture value from each mipmap. The final texture value
* is a weighted average of those two values.
*
* @type {number}
* @constant
*/
const LinearMipmapLinearFilter = 1008;
/**
* An unsigned byte data type for textures.
*
* @type {number}
* @constant
*/
const UnsignedByteType = 1009;
/**
* Reads the red, green, blue and alpha components.
*
* @type {number}
* @constant
*/
const RGBAFormat = 1023;
/**
* Discrete interpolation mode for keyframe tracks.
*
* @type {number}
* @constant
*/
const InterpolateDiscrete = 2300;
/**
* Linear interpolation mode for keyframe tracks.
*
* @type {number}
* @constant
*/
const InterpolateLinear = 2301;
/**
* Smooth interpolation mode for keyframe tracks.
*
* @type {number}
* @constant
*/
const InterpolateSmooth = 2302;
/**
* Bezier interpolation mode for keyframe tracks.
*
* Uses cubic Bezier curves with explicit 2D control points.
* Requires tangent data to be set on the track.
*
* @type {number}
* @constant
*/
const InterpolateBezier = 2303;
/**
* Zero curvature ending for animations.
*
* @type {number}
* @constant
*/
const ZeroCurvatureEnding = 2400;
/**
* Zero slope ending for animations.
*
* @type {number}
* @constant
*/
const ZeroSlopeEnding = 2401;
/**
* Wrap around ending for animations.
*
* @type {number}
* @constant
*/
const WrapAroundEnding = 2402;
/**
* sRGB color space.
*
* @type {string}
* @constant
*/
const SRGBColorSpace = "srgb";
/**
* sRGB-linear color space.
*
* @type {string}
* @constant
*/
const LinearSRGBColorSpace = "srgb-linear";
/**
* Linear transfer function.
*
* @type {string}
* @constant
*/
const LinearTransfer = "linear";
/**
* sRGB transfer function.
*
* @type {string}
* @constant
*/
const SRGBTransfer = "srgb";
/**
* WebGL coordinate system.
*
* @type {number}
* @constant
*/
const WebGLCoordinateSystem = 2e3;
/**
* Returns `true` if the given object is a typed array.
*
* @param {any} array - The object to check.
* @return {boolean} Whether the given object is a typed array.
*/
function isTypedArray(array) {
	return ArrayBuffer.isView(array) && !(array instanceof DataView);
}
/**
* Creates an XHTML element with the specified tag name.
*
* This function uses the XHTML namespace to create DOM elements,
* ensuring proper element creation in XML-based contexts.
*
* @private
* @param {string} name - The tag name of the element to create (e.g., 'canvas', 'div').
* @return {HTMLElement} The created XHTML element.
*/
function createElementNS(name) {
	return document.createElementNS("http://www.w3.org/1999/xhtml", name);
}
/**
* Internal cache for tracking warning messages to prevent duplicate warnings.
*
* @private
* @type {Object<string, boolean>}
*/
const _cache = {};
/**
* Enhances log/warn/error messages related to TSL.
*
* @param {Array<any>} params - The original message parameters.
* @returns {Array<any>} The filtered and enhanced message parameters.
*/
function enhanceLogMessage(params) {
	const message = params[0];
	if (typeof message === "string" && message.startsWith("TSL:")) {
		const stackTrace = params[1];
		if (stackTrace && stackTrace.isStackTrace) params[0] += " " + stackTrace.getLocation();
		else params[1] = "Stack trace not available. Enable \"THREE.Node.captureStackTrace\" to capture stack traces.";
	}
	return params;
}
/**
* Logs a warning message with the 'THREE.' prefix.
*
* If a custom console function is set via setConsoleFunction(), it will be used
* instead of the native console.warn. The first parameter is treated as the
* method name and is automatically prefixed with 'THREE.'.
*
* @param {...any} params - The message components. The first param is used as
*                          the method name and prefixed with 'THREE.'.
*/
function warn(...params) {
	params = enhanceLogMessage(params);
	const message = "THREE." + params.shift();
	{
		const stackTrace = params[0];
		if (stackTrace && stackTrace.isStackTrace) console.warn(stackTrace.getError(message));
		else console.warn(message, ...params);
	}
}
/**
* Logs an error message with the 'THREE.' prefix.
*
* If a custom console function is set via setConsoleFunction(), it will be used
* instead of the native console.error. The first parameter is treated as the
* method name and is automatically prefixed with 'THREE.'.
*
* @param {...any} params - The message components. The first param is used as
*                          the method name and prefixed with 'THREE.'.
*/
function error(...params) {
	params = enhanceLogMessage(params);
	const message = "THREE." + params.shift();
	{
		const stackTrace = params[0];
		if (stackTrace && stackTrace.isStackTrace) console.error(stackTrace.getError(message));
		else console.error(message, ...params);
	}
}
/**
* Logs a warning message only once, preventing duplicate warnings.
*
* This function maintains an internal cache of warning messages and will only
* output each unique warning message once. Useful for warnings that may be
* triggered repeatedly but should only be shown to the user once.
*
* @param {...any} params - The warning message components.
*/
function warnOnce(...params) {
	const message = params.join(" ");
	if (message in _cache) return;
	_cache[message] = true;
	warn(...params);
}
/**
* This modules allows to dispatch event objects on custom JavaScript objects.
*
* Main repository: [eventdispatcher.js](https://github.com/mrdoob/eventdispatcher.js/)
*
* Code Example:
* ```js
* class Car extends EventDispatcher {
* 	start() {
*		this.dispatchEvent( { type: 'start', message: 'vroom vroom!' } );
*	}
*};
*
* // Using events with the custom object
* const car = new Car();
* car.addEventListener( 'start', function ( event ) {
* 	alert( event.message );
* } );
*
* car.start();
* ```
*/
var EventDispatcher = class {
	/**
	* Adds the given event listener to the given event type.
	*
	* @param {string} type - The type of event to listen to.
	* @param {Function} listener - The function that gets called when the event is fired.
	*/
	addEventListener(type, listener) {
		if (this._listeners === void 0) this._listeners = {};
		const listeners = this._listeners;
		if (listeners[type] === void 0) listeners[type] = [];
		if (listeners[type].indexOf(listener) === -1) listeners[type].push(listener);
	}
	/**
	* Returns `true` if the given event listener has been added to the given event type.
	*
	* @param {string} type - The type of event.
	* @param {Function} listener - The listener to check.
	* @return {boolean} Whether the given event listener has been added to the given event type.
	*/
	hasEventListener(type, listener) {
		const listeners = this._listeners;
		if (listeners === void 0) return false;
		return listeners[type] !== void 0 && listeners[type].indexOf(listener) !== -1;
	}
	/**
	* Removes the given event listener from the given event type.
	*
	* @param {string} type - The type of event.
	* @param {Function} listener - The listener to remove.
	*/
	removeEventListener(type, listener) {
		const listeners = this._listeners;
		if (listeners === void 0) return;
		const listenerArray = listeners[type];
		if (listenerArray !== void 0) {
			const index = listenerArray.indexOf(listener);
			if (index !== -1) listenerArray.splice(index, 1);
		}
	}
	/**
	* Dispatches an event object.
	*
	* @param {Object} event - The event that gets fired.
	*/
	dispatchEvent(event) {
		const listeners = this._listeners;
		if (listeners === void 0) return;
		const listenerArray = listeners[event.type];
		if (listenerArray !== void 0) {
			event.target = this;
			const array = listenerArray.slice(0);
			for (let i = 0, l = array.length; i < l; i++) array[i].call(this, event);
			event.target = null;
		}
	}
};
const _lut = [
	"00",
	"01",
	"02",
	"03",
	"04",
	"05",
	"06",
	"07",
	"08",
	"09",
	"0a",
	"0b",
	"0c",
	"0d",
	"0e",
	"0f",
	"10",
	"11",
	"12",
	"13",
	"14",
	"15",
	"16",
	"17",
	"18",
	"19",
	"1a",
	"1b",
	"1c",
	"1d",
	"1e",
	"1f",
	"20",
	"21",
	"22",
	"23",
	"24",
	"25",
	"26",
	"27",
	"28",
	"29",
	"2a",
	"2b",
	"2c",
	"2d",
	"2e",
	"2f",
	"30",
	"31",
	"32",
	"33",
	"34",
	"35",
	"36",
	"37",
	"38",
	"39",
	"3a",
	"3b",
	"3c",
	"3d",
	"3e",
	"3f",
	"40",
	"41",
	"42",
	"43",
	"44",
	"45",
	"46",
	"47",
	"48",
	"49",
	"4a",
	"4b",
	"4c",
	"4d",
	"4e",
	"4f",
	"50",
	"51",
	"52",
	"53",
	"54",
	"55",
	"56",
	"57",
	"58",
	"59",
	"5a",
	"5b",
	"5c",
	"5d",
	"5e",
	"5f",
	"60",
	"61",
	"62",
	"63",
	"64",
	"65",
	"66",
	"67",
	"68",
	"69",
	"6a",
	"6b",
	"6c",
	"6d",
	"6e",
	"6f",
	"70",
	"71",
	"72",
	"73",
	"74",
	"75",
	"76",
	"77",
	"78",
	"79",
	"7a",
	"7b",
	"7c",
	"7d",
	"7e",
	"7f",
	"80",
	"81",
	"82",
	"83",
	"84",
	"85",
	"86",
	"87",
	"88",
	"89",
	"8a",
	"8b",
	"8c",
	"8d",
	"8e",
	"8f",
	"90",
	"91",
	"92",
	"93",
	"94",
	"95",
	"96",
	"97",
	"98",
	"99",
	"9a",
	"9b",
	"9c",
	"9d",
	"9e",
	"9f",
	"a0",
	"a1",
	"a2",
	"a3",
	"a4",
	"a5",
	"a6",
	"a7",
	"a8",
	"a9",
	"aa",
	"ab",
	"ac",
	"ad",
	"ae",
	"af",
	"b0",
	"b1",
	"b2",
	"b3",
	"b4",
	"b5",
	"b6",
	"b7",
	"b8",
	"b9",
	"ba",
	"bb",
	"bc",
	"bd",
	"be",
	"bf",
	"c0",
	"c1",
	"c2",
	"c3",
	"c4",
	"c5",
	"c6",
	"c7",
	"c8",
	"c9",
	"ca",
	"cb",
	"cc",
	"cd",
	"ce",
	"cf",
	"d0",
	"d1",
	"d2",
	"d3",
	"d4",
	"d5",
	"d6",
	"d7",
	"d8",
	"d9",
	"da",
	"db",
	"dc",
	"dd",
	"de",
	"df",
	"e0",
	"e1",
	"e2",
	"e3",
	"e4",
	"e5",
	"e6",
	"e7",
	"e8",
	"e9",
	"ea",
	"eb",
	"ec",
	"ed",
	"ee",
	"ef",
	"f0",
	"f1",
	"f2",
	"f3",
	"f4",
	"f5",
	"f6",
	"f7",
	"f8",
	"f9",
	"fa",
	"fb",
	"fc",
	"fd",
	"fe",
	"ff"
];
let _seed = 1234567;
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
/**
* Generate a [UUID](https://en.wikipedia.org/wiki/Universally_unique_identifier)
* (universally unique identifier).
*
* @return {string} The UUID.
*/
function generateUUID() {
	const d0 = Math.random() * 0xffffffff | 0;
	const d1 = Math.random() * 0xffffffff | 0;
	const d2 = Math.random() * 0xffffffff | 0;
	const d3 = Math.random() * 0xffffffff | 0;
	return (_lut[d0 & 255] + _lut[d0 >> 8 & 255] + _lut[d0 >> 16 & 255] + _lut[d0 >> 24 & 255] + "-" + _lut[d1 & 255] + _lut[d1 >> 8 & 255] + "-" + _lut[d1 >> 16 & 15 | 64] + _lut[d1 >> 24 & 255] + "-" + _lut[d2 & 63 | 128] + _lut[d2 >> 8 & 255] + "-" + _lut[d2 >> 16 & 255] + _lut[d2 >> 24 & 255] + _lut[d3 & 255] + _lut[d3 >> 8 & 255] + _lut[d3 >> 16 & 255] + _lut[d3 >> 24 & 255]).toLowerCase();
}
/**
* Clamps the given value between min and max.
*
* @param {number} value - The value to clamp.
* @param {number} min - The min value.
* @param {number} max - The max value.
* @return {number} The clamped value.
*/
function clamp(value, min, max) {
	return Math.max(min, Math.min(max, value));
}
/**
* Computes the Euclidean modulo of the given parameters that
* is `( ( n % m ) + m ) % m`.
*
* @param {number} n - The first parameter.
* @param {number} m - The second parameter.
* @return {number} The Euclidean modulo.
*/
function euclideanModulo(n, m) {
	return (n % m + m) % m;
}
/**
* Performs a linear mapping from range `<a1, a2>` to range `<b1, b2>`
* for the given value. `a2` must be greater than `a1`.
*
* @param {number} x - The value to be mapped.
* @param {number} a1 - Minimum value for range A.
* @param {number} a2 - Maximum value for range A.
* @param {number} b1 - Minimum value for range B.
* @param {number} b2 - Maximum value for range B.
* @return {number} The mapped value.
*/
function mapLinear(x, a1, a2, b1, b2) {
	return b1 + (x - a1) * (b2 - b1) / (a2 - a1);
}
/**
* Returns the percentage in the closed interval `[0, 1]` of the given value
* between the start and end point.
*
* @param {number} x - The start point
* @param {number} y - The end point.
* @param {number} value - A value between start and end.
* @return {number} The interpolation factor.
*/
function inverseLerp(x, y, value) {
	if (x !== y) return (value - x) / (y - x);
	else return 0;
}
/**
* Returns a value linearly interpolated from two known points based on the given interval -
* `t = 0` will return `x` and `t = 1` will return `y`.
*
* @param {number} x - The start point
* @param {number} y - The end point.
* @param {number} t - The interpolation factor in the closed interval `[0, 1]`.
* @return {number} The interpolated value.
*/
function lerp(x, y, t) {
	return (1 - t) * x + t * y;
}
/**
* Smoothly interpolate a number from `x` to `y` in  a spring-like manner using a delta
* time to maintain frame rate independent movement. For details, see
* [Frame rate independent damping using lerp](http://www.rorydriscoll.com/2016/03/07/frame-rate-independent-damping-using-lerp/).
*
* @param {number} x - The current point.
* @param {number} y - The target point.
* @param {number} lambda - A higher lambda value will make the movement more sudden,
* and a lower value will make the movement more gradual.
* @param {number} dt - Delta time in seconds.
* @return {number} The interpolated value.
*/
function damp(x, y, lambda, dt) {
	return lerp(x, y, 1 - Math.exp(-lambda * dt));
}
/**
* Returns a value that alternates between `0` and the given `length` parameter.
*
* @param {number} x - The value to pingpong.
* @param {number} [length=1] - The positive value the function will pingpong to.
* @return {number} The alternated value.
*/
function pingpong(x, length = 1) {
	return length - Math.abs(euclideanModulo(x, length * 2) - length);
}
/**
* Returns a value in the range `[0,1]` that represents the percentage that `x` has
* moved between `min` and `max`, but smoothed or slowed down the closer `x` is to
* the `min` and `max`.
*
* See [Smoothstep](http://en.wikipedia.org/wiki/Smoothstep) for more details.
*
* @param {number} x - The value to evaluate based on its position between `min` and `max`.
* @param {number} min - The min value. Any `x` value below `min` will be `0`. `min` must be lower than `max`.
* @param {number} max - The max value. Any `x` value above `max` will be `1`. `max` must be greater than `min`.
* @return {number} The alternated value.
*/
function smoothstep(x, min, max) {
	if (x <= min) return 0;
	if (x >= max) return 1;
	x = (x - min) / (max - min);
	return x * x * (3 - 2 * x);
}
/**
* A [variation on smoothstep](https://en.wikipedia.org/wiki/Smoothstep#Variations)
* that has zero 1st and 2nd order derivatives at `x=0` and `x=1`.
*
* @param {number} x - The value to evaluate based on its position between `min` and `max`.
* @param {number} min - The min value. Any `x` value below `min` will be `0`. `min` must be lower than `max`.
* @param {number} max - The max value. Any `x` value above `max` will be `1`. `max` must be greater than `min`.
* @return {number} The alternated value.
*/
function smootherstep(x, min, max) {
	if (x <= min) return 0;
	if (x >= max) return 1;
	x = (x - min) / (max - min);
	return x * x * x * (x * (x * 6 - 15) + 10);
}
/**
* Returns a random integer from `<low, high>` interval.
*
* @param {number} low - The lower value boundary.
* @param {number} high - The upper value boundary
* @return {number} A random integer.
*/
function randInt(low, high) {
	return low + Math.floor(Math.random() * (high - low + 1));
}
/**
* Returns a random float from `<low, high>` interval.
*
* @param {number} low - The lower value boundary.
* @param {number} high - The upper value boundary
* @return {number} A random float.
*/
function randFloat(low, high) {
	return low + Math.random() * (high - low);
}
/**
* Returns a random integer from `<-range/2, range/2>` interval.
*
* @param {number} range - Defines the value range.
* @return {number} A random float.
*/
function randFloatSpread(range) {
	return range * (.5 - Math.random());
}
/**
* Returns a deterministic pseudo-random float in the interval `[0, 1]`.
*
* @param {number} [s] - The integer seed.
* @return {number} A random float.
*/
function seededRandom(s) {
	if (s !== void 0) _seed = s;
	let t = _seed += 0x6d2b79f5;
	t = Math.imul(t ^ t >>> 15, t | 1);
	t ^= t + Math.imul(t ^ t >>> 7, t | 61);
	return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
/**
* Converts degrees to radians.
*
* @param {number} degrees - A value in degrees.
* @return {number} The converted value in radians.
*/
function degToRad(degrees) {
	return degrees * DEG2RAD;
}
/**
* Converts radians to degrees.
*
* @param {number} radians - A value in radians.
* @return {number} The converted value in degrees.
*/
function radToDeg(radians) {
	return radians * RAD2DEG;
}
/**
* Returns `true` if the given integer is a power of two.
*
* @param {number} value - The value to check.
* @return {boolean} Whether the given integer is a power of two or not.
*/
function isPowerOfTwo(value) {
	return value > 0 && Number.isInteger(value) && 2 ** Math.round(Math.log2(value)) === value;
}
/**
* Returns the smallest power of two that is greater than or equal to the given number.
*
* @param {number} value - The value to find a POT for. Must be greater than `0`.
* @return {number} The smallest power of two that is greater than or equal to the given number.
*/
function ceilPowerOfTwo(value) {
	return Math.pow(2, Math.ceil(Math.log(value) / Math.LN2));
}
/**
* Returns the largest power of two that is less than or equal to the given number.
*
* @param {number} value - The value to find a POT for. Must be greater than `0`.
* @return {number} The largest power of two that is less than or equal to the given number.
*/
function floorPowerOfTwo(value) {
	return Math.pow(2, Math.floor(Math.log(value) / Math.LN2));
}
/**
* Sets the given quaternion from the [Intrinsic Proper Euler Angles](https://en.wikipedia.org/wiki/Euler_angles)
* defined by the given angles and order.
*
* Rotations are applied to the axes in the order specified by order:
* rotation by angle `a` is applied first, then by angle `b`, then by angle `c`.
*
* @param {Quaternion} q - The quaternion to set.
* @param {number} a - The rotation applied to the first axis, in radians.
* @param {number} b - The rotation applied to the second axis, in radians.
* @param {number} c - The rotation applied to the third axis, in radians.
* @param {('XYX'|'XZX'|'YXY'|'YZY'|'ZXZ'|'ZYZ')} order - A string specifying the axes order.
*/
function setQuaternionFromProperEuler(q, a, b, c, order) {
	const cos = Math.cos;
	const sin = Math.sin;
	const c2 = cos(b / 2);
	const s2 = sin(b / 2);
	const c13 = cos((a + c) / 2);
	const s13 = sin((a + c) / 2);
	const c1_3 = cos((a - c) / 2);
	const s1_3 = sin((a - c) / 2);
	const c3_1 = cos((c - a) / 2);
	const s3_1 = sin((c - a) / 2);
	switch (order) {
		case "XYX":
			q.set(c2 * s13, s2 * c1_3, s2 * s1_3, c2 * c13);
			break;
		case "YZY":
			q.set(s2 * s1_3, c2 * s13, s2 * c1_3, c2 * c13);
			break;
		case "ZXZ":
			q.set(s2 * c1_3, s2 * s1_3, c2 * s13, c2 * c13);
			break;
		case "XZX":
			q.set(c2 * s13, s2 * s3_1, s2 * c3_1, c2 * c13);
			break;
		case "YXY":
			q.set(s2 * c3_1, c2 * s13, s2 * s3_1, c2 * c13);
			break;
		case "ZYZ":
			q.set(s2 * s3_1, s2 * c3_1, c2 * s13, c2 * c13);
			break;
		default: warn("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: " + order);
	}
}
/**
* Returns the factor used by {@link normalize} and {@link denormalize} for the given typed array,
* or `undefined` if the values are not scaled (float arrays) or the array type is not supported.
*
* @param {TypedArray} array - The typed array that defines the data type of the value.
* @return {number|undefined} The normalization factor.
*/
function getNormalizationScale(array) {
	switch (array.constructor) {
		case Uint32Array: return 0xffffffff;
		case Uint16Array: return 65535;
		case Uint8Array:
		case Uint8ClampedArray: return 255;
		case Int32Array: return 0x7fffffff;
		case Int16Array: return 32767;
		case Int8Array: return 127;
		default: return;
	}
}
/**
* Denormalizes the given value according to the given typed array.
*
* @param {number} value - The value to denormalize.
* @param {TypedArray} array - The typed array that defines the data type of the value.
* @return {number} The denormalized (float) value in the range `[0,1]` or `[-1,1]`
*/
function denormalize(value, array) {
	if (array.constructor === Float32Array) return value;
	const scale = getNormalizationScale(array);
	if (scale === void 0) throw new Error("THREE.MathUtils: Invalid component type.");
	return Math.max(value / scale, -1);
}
/**
* Normalizes the given value according to the given typed array.
*
* @param {number} value - The float value in the range `[0,1]` or `[-1,1]` to normalize.
* @param {TypedArray} array - The typed array that defines the data type of the value.
* @return {number} The normalized value.
*/
function normalize(value, array) {
	if (array.constructor === Float32Array) return value;
	const scale = getNormalizationScale(array);
	if (scale === void 0) throw new Error("THREE.MathUtils: Invalid component type.");
	return Math.round(value * scale);
}
/**
* @class
* @classdesc A collection of math utility functions.
* @hideconstructor
*/
const MathUtils = {
	DEG2RAD,
	RAD2DEG,
	/**
	* Generate a [UUID](https://en.wikipedia.org/wiki/Universally_unique_identifier)
	* (universally unique identifier).
	*
	* @static
	* @method
	* @return {string} The UUID.
	*/
	generateUUID,
	/**
	* Clamps the given value between min and max.
	*
	* @static
	* @method
	* @param {number} value - The value to clamp.
	* @param {number} min - The min value.
	* @param {number} max - The max value.
	* @return {number} The clamped value.
	*/
	clamp,
	/**
	* Computes the Euclidean modulo of the given parameters that
	* is `( ( n % m ) + m ) % m`.
	*
	* @static
	* @method
	* @param {number} n - The first parameter.
	* @param {number} m - The second parameter.
	* @return {number} The Euclidean modulo.
	*/
	euclideanModulo,
	/**
	* Performs a linear mapping from range `<a1, a2>` to range `<b1, b2>`
	* for the given value.
	*
	* @static
	* @method
	* @param {number} x - The value to be mapped.
	* @param {number} a1 - Minimum value for range A.
	* @param {number} a2 - Maximum value for range A.
	* @param {number} b1 - Minimum value for range B.
	* @param {number} b2 - Maximum value for range B.
	* @return {number} The mapped value.
	*/
	mapLinear,
	/**
	* Returns the percentage in the closed interval `[0, 1]` of the given value
	* between the start and end point.
	*
	* @static
	* @method
	* @param {number} x - The start point
	* @param {number} y - The end point.
	* @param {number} value - A value between start and end.
	* @return {number} The interpolation factor.
	*/
	inverseLerp,
	/**
	* Returns a value linearly interpolated from two known points based on the given interval -
	* `t = 0` will return `x` and `t = 1` will return `y`.
	*
	* @static
	* @method
	* @param {number} x - The start point
	* @param {number} y - The end point.
	* @param {number} t - The interpolation factor in the closed interval `[0, 1]`.
	* @return {number} The interpolated value.
	*/
	lerp,
	/**
	* Smoothly interpolate a number from `x` to `y` in  a spring-like manner using a delta
	* time to maintain frame rate independent movement. For details, see
	* [Frame rate independent damping using lerp](http://www.rorydriscoll.com/2016/03/07/frame-rate-independent-damping-using-lerp/).
	*
	* @static
	* @method
	* @param {number} x - The current point.
	* @param {number} y - The target point.
	* @param {number} lambda - A higher lambda value will make the movement more sudden,
	* and a lower value will make the movement more gradual.
	* @param {number} dt - Delta time in seconds.
	* @return {number} The interpolated value.
	*/
	damp,
	/**
	* Returns a value that alternates between `0` and the given `length` parameter.
	*
	* @static
	* @method
	* @param {number} x - The value to pingpong.
	* @param {number} [length=1] - The positive value the function will pingpong to.
	* @return {number} The alternated value.
	*/
	pingpong,
	/**
	* Returns a value in the range `[0,1]` that represents the percentage that `x` has
	* moved between `min` and `max`, but smoothed or slowed down the closer `x` is to
	* the `min` and `max`.
	*
	* See [Smoothstep](http://en.wikipedia.org/wiki/Smoothstep) for more details.
	*
	* @static
	* @method
	* @param {number} x - The value to evaluate based on its position between min and max.
	* @param {number} min - The min value. Any x value below min will be `0`.
	* @param {number} max - The max value. Any x value above max will be `1`.
	* @return {number} The alternated value.
	*/
	smoothstep,
	/**
	* A [variation on smoothstep](https://en.wikipedia.org/wiki/Smoothstep#Variations)
	* that has zero 1st and 2nd order derivatives at x=0 and x=1.
	*
	* @static
	* @method
	* @param {number} x - The value to evaluate based on its position between min and max.
	* @param {number} min - The min value. Any x value below min will be `0`.
	* @param {number} max - The max value. Any x value above max will be `1`.
	* @return {number} The alternated value.
	*/
	smootherstep,
	/**
	* Returns a random integer from `<low, high>` interval.
	*
	* @static
	* @method
	* @param {number} low - The lower value boundary.
	* @param {number} high - The upper value boundary
	* @return {number} A random integer.
	*/
	randInt,
	/**
	* Returns a random float from `<low, high>` interval.
	*
	* @static
	* @method
	* @param {number} low - The lower value boundary.
	* @param {number} high - The upper value boundary
	* @return {number} A random float.
	*/
	randFloat,
	/**
	* Returns a random integer from `<-range/2, range/2>` interval.
	*
	* @static
	* @method
	* @param {number} range - Defines the value range.
	* @return {number} A random float.
	*/
	randFloatSpread,
	/**
	* Returns a deterministic pseudo-random float in the interval `[0, 1]`.
	*
	* @static
	* @method
	* @param {number} [s] - The integer seed.
	* @return {number} A random float.
	*/
	seededRandom,
	/**
	* Converts degrees to radians.
	*
	* @static
	* @method
	* @param {number} degrees - A value in degrees.
	* @return {number} The converted value in radians.
	*/
	degToRad,
	/**
	* Converts radians to degrees.
	*
	* @static
	* @method
	* @param {number} radians - A value in radians.
	* @return {number} The converted value in degrees.
	*/
	radToDeg,
	/**
	* Returns `true` if the given number is a power of two.
	*
	* @static
	* @method
	* @param {number} value - The value to check.
	* @return {boolean} Whether the given number is a power of two or not.
	*/
	isPowerOfTwo,
	/**
	* Returns the smallest power of two that is greater than or equal to the given number.
	*
	* @static
	* @method
	* @param {number} value - The value to find a POT for.
	* @return {number} The smallest power of two that is greater than or equal to the given number.
	*/
	ceilPowerOfTwo,
	/**
	* Returns the largest power of two that is less than or equal to the given number.
	*
	* @static
	* @method
	* @param {number} value - The value to find a POT for.
	* @return {number} The largest power of two that is less than or equal to the given number.
	*/
	floorPowerOfTwo,
	/**
	* Sets the given quaternion from the [Intrinsic Proper Euler Angles](https://en.wikipedia.org/wiki/Euler_angles)
	* defined by the given angles and order.
	*
	* Rotations are applied to the axes in the order specified by order:
	* rotation by angle `a` is applied first, then by angle `b`, then by angle `c`.
	*
	* @static
	* @method
	* @param {Quaternion} q - The quaternion to set.
	* @param {number} a - The rotation applied to the first axis, in radians.
	* @param {number} b - The rotation applied to the second axis, in radians.
	* @param {number} c - The rotation applied to the third axis, in radians.
	* @param {('XYX'|'XZX'|'YXY'|'YZY'|'ZXZ'|'ZYZ')} order - A string specifying the axes order.
	*/
	setQuaternionFromProperEuler,
	/**
	* Normalizes the given value according to the given typed array.
	*
	* @static
	* @method
	* @param {number} value - The float value in the range `[0,1]` to normalize.
	* @param {TypedArray} array - The typed array that defines the data type of the value.
	* @return {number} The normalize value.
	*/
	normalize,
	/**
	* Denormalizes the given value according to the given typed array.
	*
	* @static
	* @method
	* @param {number} value - The value to denormalize.
	* @param {TypedArray} array - The typed array that defines the data type of the value.
	* @return {number} The denormalize (float) value in the range `[0,1]`.
	*/
	denormalize
};
/**
* Class representing a 2D vector. A 2D vector is an ordered pair of numbers
* (labeled x and y), which can be used to represent a number of things, such as:
*
* - A point in 2D space (i.e. a position on a plane).
* - A direction and length across a plane. In three.js the length will
* always be the Euclidean distance(straight-line distance) from `(0, 0)` to `(x, y)`
* and the direction is also measured from `(0, 0)` towards `(x, y)`.
* - Any arbitrary ordered pair of numbers.
*
* There are other things a 2D vector can be used to represent, such as
* momentum vectors, complex numbers and so on, however these are the most
* common uses in three.js.
*
* Iterating through a vector instance will yield its components `(x, y)` in
* the corresponding order.
* ```js
* const a = new THREE.Vector2( 0, 1 );
*
* //no arguments; will be initialised to (0, 0)
* const b = new THREE.Vector2( );
*
* const d = a.distanceTo( b );
* ```
*/
var Vector2 = class {
	static {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.prototype.isVector2 = true;
	}
	/**
	* Constructs a new 2D vector.
	*
	* @param {number} [x=0] - The x value of this vector.
	* @param {number} [y=0] - The y value of this vector.
	*/
	constructor(x = 0, y = 0) {
		/**
		* The x value of this vector.
		*
		* @type {number}
		*/
		this.x = x;
		/**
		* The y value of this vector.
		*
		* @type {number}
		*/
		this.y = y;
	}
	/**
	* Alias for {@link Vector2#x}.
	*
	* @type {number}
	*/
	get width() {
		return this.x;
	}
	set width(value) {
		this.x = value;
	}
	/**
	* Alias for {@link Vector2#y}.
	*
	* @type {number}
	*/
	get height() {
		return this.y;
	}
	set height(value) {
		this.y = value;
	}
	/**
	* Sets the vector components.
	*
	* @param {number} x - The value of the x component.
	* @param {number} y - The value of the y component.
	* @return {Vector2} A reference to this vector.
	*/
	set(x, y) {
		this.x = x;
		this.y = y;
		return this;
	}
	/**
	* Sets the vector components to the same value.
	*
	* @param {number} scalar - The value to set for all vector components.
	* @return {Vector2} A reference to this vector.
	*/
	setScalar(scalar) {
		this.x = scalar;
		this.y = scalar;
		return this;
	}
	/**
	* Sets the vector's x component to the given value
	*
	* @param {number} x - The value to set.
	* @return {Vector2} A reference to this vector.
	*/
	setX(x) {
		this.x = x;
		return this;
	}
	/**
	* Sets the vector's y component to the given value
	*
	* @param {number} y - The value to set.
	* @return {Vector2} A reference to this vector.
	*/
	setY(y) {
		this.y = y;
		return this;
	}
	/**
	* Allows to set a vector component with an index.
	*
	* @param {number} index - The component index. `0` equals to x, `1` equals to y.
	* @param {number} value - The value to set.
	* @return {Vector2} A reference to this vector.
	*/
	setComponent(index, value) {
		switch (index) {
			case 0:
				this.x = value;
				break;
			case 1:
				this.y = value;
				break;
			default: throw new Error("THREE.Vector2: index is out of range: " + index);
		}
		return this;
	}
	/**
	* Returns the value of the vector component which matches the given index.
	*
	* @param {number} index - The component index. `0` equals to x, `1` equals to y.
	* @return {number} A vector component value.
	*/
	getComponent(index) {
		switch (index) {
			case 0: return this.x;
			case 1: return this.y;
			default: throw new Error("THREE.Vector2: index is out of range: " + index);
		}
	}
	/**
	* Returns a new vector with copied values from this instance.
	*
	* @return {Vector2} A clone of this instance.
	*/
	clone() {
		return new this.constructor(this.x, this.y);
	}
	/**
	* Copies the values of the given vector to this instance.
	*
	* @param {Vector2} v - The vector to copy.
	* @return {Vector2} A reference to this vector.
	*/
	copy(v) {
		this.x = v.x;
		this.y = v.y;
		return this;
	}
	/**
	* Adds the given vector to this instance.
	*
	* @param {Vector2} v - The vector to add.
	* @return {Vector2} A reference to this vector.
	*/
	add(v) {
		this.x += v.x;
		this.y += v.y;
		return this;
	}
	/**
	* Adds the given scalar value to all components of this instance.
	*
	* @param {number} s - The scalar to add.
	* @return {Vector2} A reference to this vector.
	*/
	addScalar(s) {
		this.x += s;
		this.y += s;
		return this;
	}
	/**
	* Adds the given vectors and stores the result in this instance.
	*
	* @param {Vector2} a - The first vector.
	* @param {Vector2} b - The second vector.
	* @return {Vector2} A reference to this vector.
	*/
	addVectors(a, b) {
		this.x = a.x + b.x;
		this.y = a.y + b.y;
		return this;
	}
	/**
	* Adds the given vector scaled by the given factor to this instance.
	*
	* @param {Vector2} v - The vector.
	* @param {number} s - The factor that scales `v`.
	* @return {Vector2} A reference to this vector.
	*/
	addScaledVector(v, s) {
		this.x += v.x * s;
		this.y += v.y * s;
		return this;
	}
	/**
	* Subtracts the given vector from this instance.
	*
	* @param {Vector2} v - The vector to subtract.
	* @return {Vector2} A reference to this vector.
	*/
	sub(v) {
		this.x -= v.x;
		this.y -= v.y;
		return this;
	}
	/**
	* Subtracts the given scalar value from all components of this instance.
	*
	* @param {number} s - The scalar to subtract.
	* @return {Vector2} A reference to this vector.
	*/
	subScalar(s) {
		this.x -= s;
		this.y -= s;
		return this;
	}
	/**
	* Subtracts the given vectors and stores the result in this instance.
	*
	* @param {Vector2} a - The first vector.
	* @param {Vector2} b - The second vector.
	* @return {Vector2} A reference to this vector.
	*/
	subVectors(a, b) {
		this.x = a.x - b.x;
		this.y = a.y - b.y;
		return this;
	}
	/**
	* Multiplies the given vector with this instance.
	*
	* @param {Vector2} v - The vector to multiply.
	* @return {Vector2} A reference to this vector.
	*/
	multiply(v) {
		this.x *= v.x;
		this.y *= v.y;
		return this;
	}
	/**
	* Multiplies the given scalar value with all components of this instance.
	*
	* @param {number} scalar - The scalar to multiply.
	* @return {Vector2} A reference to this vector.
	*/
	multiplyScalar(scalar) {
		this.x *= scalar;
		this.y *= scalar;
		return this;
	}
	/**
	* Divides this instance by the given vector.
	*
	* @param {Vector2} v - The vector to divide.
	* @return {Vector2} A reference to this vector.
	*/
	divide(v) {
		this.x /= v.x;
		this.y /= v.y;
		return this;
	}
	/**
	* Divides this vector by the given scalar.
	*
	* @param {number} scalar - The scalar to divide.
	* @return {Vector2} A reference to this vector.
	*/
	divideScalar(scalar) {
		return this.multiplyScalar(1 / scalar);
	}
	/**
	* Multiplies this vector (with an implicit 1 as the 3rd component) by
	* the given 3x3 matrix.
	*
	* @param {Matrix3} m - The matrix to apply.
	* @return {Vector2} A reference to this vector.
	*/
	applyMatrix3(m) {
		const x = this.x, y = this.y;
		const e = m.elements;
		this.x = e[0] * x + e[3] * y + e[6];
		this.y = e[1] * x + e[4] * y + e[7];
		return this;
	}
	/**
	* If this vector's x or y value is greater than the given vector's x or y
	* value, replace that value with the corresponding min value.
	*
	* @param {Vector2} v - The vector.
	* @return {Vector2} A reference to this vector.
	*/
	min(v) {
		this.x = Math.min(this.x, v.x);
		this.y = Math.min(this.y, v.y);
		return this;
	}
	/**
	* If this vector's x or y value is less than the given vector's x or y
	* value, replace that value with the corresponding max value.
	*
	* @param {Vector2} v - The vector.
	* @return {Vector2} A reference to this vector.
	*/
	max(v) {
		this.x = Math.max(this.x, v.x);
		this.y = Math.max(this.y, v.y);
		return this;
	}
	/**
	* If this vector's x or y value is greater than the max vector's x or y
	* value, it is replaced by the corresponding value.
	* If this vector's x or y value is less than the min vector's x or y value,
	* it is replaced by the corresponding value.
	*
	* @param {Vector2} min - The minimum x and y values.
	* @param {Vector2} max - The maximum x and y values in the desired range.
	* @return {Vector2} A reference to this vector.
	*/
	clamp(min, max) {
		this.x = clamp(this.x, min.x, max.x);
		this.y = clamp(this.y, min.y, max.y);
		return this;
	}
	/**
	* If this vector's x or y values are greater than the max value, they are
	* replaced by the max value.
	* If this vector's x or y values are less than the min value, they are
	* replaced by the min value.
	*
	* @param {number} minVal - The minimum value the components will be clamped to.
	* @param {number} maxVal - The maximum value the components will be clamped to.
	* @return {Vector2} A reference to this vector.
	*/
	clampScalar(minVal, maxVal) {
		this.x = clamp(this.x, minVal, maxVal);
		this.y = clamp(this.y, minVal, maxVal);
		return this;
	}
	/**
	* If this vector's length is greater than the max value, it is replaced by
	* the max value.
	* If this vector's length is less than the min value, it is replaced by the
	* min value.
	*
	* @param {number} min - The minimum value the vector length will be clamped to.
	* @param {number} max - The maximum value the vector length will be clamped to.
	* @return {Vector2} A reference to this vector.
	*/
	clampLength(min, max) {
		const length = this.length();
		return this.divideScalar(length || 1).multiplyScalar(clamp(length, min, max));
	}
	/**
	* The components of this vector are rounded down to the nearest integer value.
	*
	* @return {Vector2} A reference to this vector.
	*/
	floor() {
		this.x = Math.floor(this.x);
		this.y = Math.floor(this.y);
		return this;
	}
	/**
	* The components of this vector are rounded up to the nearest integer value.
	*
	* @return {Vector2} A reference to this vector.
	*/
	ceil() {
		this.x = Math.ceil(this.x);
		this.y = Math.ceil(this.y);
		return this;
	}
	/**
	* The components of this vector are rounded to the nearest integer value
	*
	* @return {Vector2} A reference to this vector.
	*/
	round() {
		this.x = Math.round(this.x);
		this.y = Math.round(this.y);
		return this;
	}
	/**
	* The components of this vector are rounded towards zero (up if negative,
	* down if positive) to an integer value.
	*
	* @return {Vector2} A reference to this vector.
	*/
	roundToZero() {
		this.x = Math.trunc(this.x);
		this.y = Math.trunc(this.y);
		return this;
	}
	/**
	* Inverts this vector - i.e. sets x = -x and y = -y.
	*
	* @return {Vector2} A reference to this vector.
	*/
	negate() {
		this.x = -this.x;
		this.y = -this.y;
		return this;
	}
	/**
	* Calculates the dot product of the given vector with this instance.
	*
	* @param {Vector2} v - The vector to compute the dot product with.
	* @return {number} The result of the dot product.
	*/
	dot(v) {
		return this.x * v.x + this.y * v.y;
	}
	/**
	* Calculates the cross product of the given vector with this instance.
	*
	* @param {Vector2} v - The vector to compute the cross product with.
	* @return {number} The result of the cross product.
	*/
	cross(v) {
		return this.x * v.y - this.y * v.x;
	}
	/**
	* Computes the square of the Euclidean length (straight-line length) from
	* (0, 0) to (x, y). If you are comparing the lengths of vectors, you should
	* compare the length squared instead as it is slightly more efficient to calculate.
	*
	* @return {number} The square length of this vector.
	*/
	lengthSq() {
		return this.x * this.x + this.y * this.y;
	}
	/**
	* Computes the  Euclidean length (straight-line length) from (0, 0) to (x, y).
	*
	* @return {number} The length of this vector.
	*/
	length() {
		return Math.sqrt(this.x * this.x + this.y * this.y);
	}
	/**
	* Computes the Manhattan length of this vector.
	*
	* @return {number} The length of this vector.
	*/
	manhattanLength() {
		return Math.abs(this.x) + Math.abs(this.y);
	}
	/**
	* Converts this vector to a unit vector - that is, sets it equal to a vector
	* with the same direction as this one, but with a vector length of `1`.
	*
	* @return {Vector2} A reference to this vector.
	*/
	normalize() {
		return this.divideScalar(this.length() || 1);
	}
	/**
	* Computes the angle in radians of this vector with respect to the positive x-axis.
	*
	* @return {number} The angle in radians.
	*/
	angle() {
		return Math.atan2(-this.y, -this.x) + Math.PI;
	}
	/**
	* Returns the angle between the given vector and this instance in radians.
	*
	* @param {Vector2} v - The vector to compute the angle with.
	* @return {number} The angle in radians.
	*/
	angleTo(v) {
		const denominator = Math.sqrt(this.lengthSq() * v.lengthSq());
		if (denominator === 0) return Math.PI / 2;
		const theta = this.dot(v) / denominator;
		return Math.acos(clamp(theta, -1, 1));
	}
	/**
	* Computes the distance from the given vector to this instance.
	*
	* @param {Vector2} v - The vector to compute the distance to.
	* @return {number} The distance.
	*/
	distanceTo(v) {
		return Math.sqrt(this.distanceToSquared(v));
	}
	/**
	* Computes the squared distance from the given vector to this instance.
	* If you are just comparing the distance with another distance, you should compare
	* the distance squared instead as it is slightly more efficient to calculate.
	*
	* @param {Vector2} v - The vector to compute the squared distance to.
	* @return {number} The squared distance.
	*/
	distanceToSquared(v) {
		const dx = this.x - v.x, dy = this.y - v.y;
		return dx * dx + dy * dy;
	}
	/**
	* Computes the Manhattan distance from the given vector to this instance.
	*
	* @param {Vector2} v - The vector to compute the Manhattan distance to.
	* @return {number} The Manhattan distance.
	*/
	manhattanDistanceTo(v) {
		return Math.abs(this.x - v.x) + Math.abs(this.y - v.y);
	}
	/**
	* Sets this vector to a vector with the same direction as this one, but
	* with the specified length.
	*
	* @param {number} length - The new length of this vector.
	* @return {Vector2} A reference to this vector.
	*/
	setLength(length) {
		return this.normalize().multiplyScalar(length);
	}
	/**
	* Linearly interpolates between the given vector and this instance, where
	* alpha is the percent distance along the line - alpha = 0 will be this
	* vector, and alpha = 1 will be the given one.
	*
	* @param {Vector2} v - The vector to interpolate towards.
	* @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
	* @return {Vector2} A reference to this vector.
	*/
	lerp(v, alpha) {
		this.x += (v.x - this.x) * alpha;
		this.y += (v.y - this.y) * alpha;
		return this;
	}
	/**
	* Linearly interpolates between the given vectors, where alpha is the percent
	* distance along the line - alpha = 0 will be first vector, and alpha = 1 will
	* be the second one. The result is stored in this instance.
	*
	* @param {Vector2} v1 - The first vector.
	* @param {Vector2} v2 - The second vector.
	* @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
	* @return {Vector2} A reference to this vector.
	*/
	lerpVectors(v1, v2, alpha) {
		this.x = v1.x + (v2.x - v1.x) * alpha;
		this.y = v1.y + (v2.y - v1.y) * alpha;
		return this;
	}
	/**
	* Returns `true` if this vector is equal with the given one.
	*
	* @param {Vector2} v - The vector to test for equality.
	* @return {boolean} Whether this vector is equal with the given one.
	*/
	equals(v) {
		return v.x === this.x && v.y === this.y;
	}
	/**
	* Sets this vector's x value to be `array[ offset ]` and y
	* value to be `array[ offset + 1 ]`.
	*
	* @param {Array<number>} array - An array holding the vector component values.
	* @param {number} [offset=0] - The offset into the array.
	* @return {Vector2} A reference to this vector.
	*/
	fromArray(array, offset = 0) {
		this.x = array[offset];
		this.y = array[offset + 1];
		return this;
	}
	/**
	* Writes the components of this vector to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number>} [array=[]] - The target array holding the vector components.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number>} The vector components.
	*/
	toArray(array = [], offset = 0) {
		array[offset] = this.x;
		array[offset + 1] = this.y;
		return array;
	}
	/**
	* Sets the components of this vector from the given buffer attribute.
	*
	* @param {BufferAttribute} attribute - The buffer attribute holding vector data.
	* @param {number} index - The index into the attribute.
	* @return {Vector2} A reference to this vector.
	*/
	fromBufferAttribute(attribute, index) {
		this.x = attribute.getX(index);
		this.y = attribute.getY(index);
		return this;
	}
	/**
	* Rotates this vector around the given center by the given angle.
	*
	* @param {Vector2} center - The point around which to rotate.
	* @param {number} angle - The angle to rotate, in radians.
	* @return {Vector2} A reference to this vector.
	*/
	rotateAround(center, angle) {
		const c = Math.cos(angle), s = Math.sin(angle);
		const x = this.x - center.x;
		const y = this.y - center.y;
		this.x = x * c - y * s + center.x;
		this.y = x * s + y * c + center.y;
		return this;
	}
	/**
	* Sets each component of this vector to a pseudo-random value between `0` and
	* `1`, excluding `1`.
	*
	* @return {Vector2} A reference to this vector.
	*/
	random() {
		this.x = Math.random();
		this.y = Math.random();
		return this;
	}
	*[Symbol.iterator]() {
		yield this.x;
		yield this.y;
	}
};
/**
* Class for representing a Quaternion. Quaternions are used in three.js to represent rotations.
*
* Iterating through a vector instance will yield its components `(x, y, z, w)` in
* the corresponding order.
*
* Note that three.js expects Quaternions to be normalized.
* ```js
* const quaternion = new THREE.Quaternion();
* quaternion.setFromAxisAngle( new THREE.Vector3( 0, 1, 0 ), Math.PI / 2 );
*
* const vector = new THREE.Vector3( 1, 0, 0 );
* vector.applyQuaternion( quaternion );
* ```
*/
var Quaternion = class {
	/**
	* Constructs a new quaternion.
	*
	* @param {number} [x=0] - The x value of this quaternion.
	* @param {number} [y=0] - The y value of this quaternion.
	* @param {number} [z=0] - The z value of this quaternion.
	* @param {number} [w=1] - The w value of this quaternion.
	*/
	constructor(x = 0, y = 0, z = 0, w = 1) {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isQuaternion = true;
		this._x = x;
		this._y = y;
		this._z = z;
		this._w = w;
	}
	/**
	* Interpolates between two quaternions via SLERP. This implementation assumes the
	* quaternion data are managed in flat arrays.
	*
	* @param {Array<number>} dst - The destination array.
	* @param {number} dstOffset - An offset into the destination array.
	* @param {Array<number>} src0 - The source array of the first quaternion.
	* @param {number} srcOffset0 - An offset into the first source array.
	* @param {Array<number>} src1 -  The source array of the second quaternion.
	* @param {number} srcOffset1 - An offset into the second source array.
	* @param {number} t - The interpolation factor. A value in the range `[0,1]` will interpolate. A value outside the range `[0,1]` will extrapolate.
	* @see {@link Quaternion#slerp}
	*/
	static slerpFlat(dst, dstOffset, src0, srcOffset0, src1, srcOffset1, t) {
		let x0 = src0[srcOffset0 + 0], y0 = src0[srcOffset0 + 1], z0 = src0[srcOffset0 + 2], w0 = src0[srcOffset0 + 3];
		let x1 = src1[srcOffset1 + 0], y1 = src1[srcOffset1 + 1], z1 = src1[srcOffset1 + 2], w1 = src1[srcOffset1 + 3];
		if (w0 !== w1 || x0 !== x1 || y0 !== y1 || z0 !== z1) {
			let dot = x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1;
			if (dot < 0) {
				x1 = -x1;
				y1 = -y1;
				z1 = -z1;
				w1 = -w1;
				dot = -dot;
			}
			let s = 1 - t;
			if (dot < .9995) {
				const theta = Math.acos(dot);
				const sin = Math.sin(theta);
				s = Math.sin(s * theta) / sin;
				t = Math.sin(t * theta) / sin;
				x0 = x0 * s + x1 * t;
				y0 = y0 * s + y1 * t;
				z0 = z0 * s + z1 * t;
				w0 = w0 * s + w1 * t;
			} else {
				x0 = x0 * s + x1 * t;
				y0 = y0 * s + y1 * t;
				z0 = z0 * s + z1 * t;
				w0 = w0 * s + w1 * t;
				const f = 1 / Math.sqrt(x0 * x0 + y0 * y0 + z0 * z0 + w0 * w0);
				x0 *= f;
				y0 *= f;
				z0 *= f;
				w0 *= f;
			}
		}
		dst[dstOffset] = x0;
		dst[dstOffset + 1] = y0;
		dst[dstOffset + 2] = z0;
		dst[dstOffset + 3] = w0;
	}
	/**
	* Multiplies two quaternions. This implementation assumes the quaternion data are managed
	* in flat arrays.
	*
	* @param {Array<number>} dst - The destination array.
	* @param {number} dstOffset - An offset into the destination array.
	* @param {Array<number>} src0 - The source array of the first quaternion.
	* @param {number} srcOffset0 - An offset into the first source array.
	* @param {Array<number>} src1 -  The source array of the second quaternion.
	* @param {number} srcOffset1 - An offset into the second source array.
	* @return {Array<number>} The destination array.
	* @see {@link Quaternion#multiplyQuaternions}.
	*/
	static multiplyQuaternionsFlat(dst, dstOffset, src0, srcOffset0, src1, srcOffset1) {
		const x0 = src0[srcOffset0];
		const y0 = src0[srcOffset0 + 1];
		const z0 = src0[srcOffset0 + 2];
		const w0 = src0[srcOffset0 + 3];
		const x1 = src1[srcOffset1];
		const y1 = src1[srcOffset1 + 1];
		const z1 = src1[srcOffset1 + 2];
		const w1 = src1[srcOffset1 + 3];
		dst[dstOffset] = x0 * w1 + w0 * x1 + y0 * z1 - z0 * y1;
		dst[dstOffset + 1] = y0 * w1 + w0 * y1 + z0 * x1 - x0 * z1;
		dst[dstOffset + 2] = z0 * w1 + w0 * z1 + x0 * y1 - y0 * x1;
		dst[dstOffset + 3] = w0 * w1 - x0 * x1 - y0 * y1 - z0 * z1;
		return dst;
	}
	/**
	* The x value of this quaternion.
	*
	* @type {number}
	* @default 0
	*/
	get x() {
		return this._x;
	}
	set x(value) {
		this._x = value;
		this._onChangeCallback();
	}
	/**
	* The y value of this quaternion.
	*
	* @type {number}
	* @default 0
	*/
	get y() {
		return this._y;
	}
	set y(value) {
		this._y = value;
		this._onChangeCallback();
	}
	/**
	* The z value of this quaternion.
	*
	* @type {number}
	* @default 0
	*/
	get z() {
		return this._z;
	}
	set z(value) {
		this._z = value;
		this._onChangeCallback();
	}
	/**
	* The w value of this quaternion.
	*
	* @type {number}
	* @default 1
	*/
	get w() {
		return this._w;
	}
	set w(value) {
		this._w = value;
		this._onChangeCallback();
	}
	/**
	* Sets the quaternion components.
	*
	* @param {number} x - The x value of this quaternion.
	* @param {number} y - The y value of this quaternion.
	* @param {number} z - The z value of this quaternion.
	* @param {number} w - The w value of this quaternion.
	* @return {Quaternion} A reference to this quaternion.
	*/
	set(x, y, z, w) {
		this._x = x;
		this._y = y;
		this._z = z;
		this._w = w;
		this._onChangeCallback();
		return this;
	}
	/**
	* Returns a new quaternion with copied values from this instance.
	*
	* @return {Quaternion} A clone of this instance.
	*/
	clone() {
		return new this.constructor(this._x, this._y, this._z, this._w);
	}
	/**
	* Copies the values of the given quaternion to this instance.
	*
	* @param {Quaternion} quaternion - The quaternion to copy.
	* @return {Quaternion} A reference to this quaternion.
	*/
	copy(quaternion) {
		this._x = quaternion.x;
		this._y = quaternion.y;
		this._z = quaternion.z;
		this._w = quaternion.w;
		this._onChangeCallback();
		return this;
	}
	/**
	* Sets this quaternion from the rotation specified by the given
	* Euler angles.
	*
	* @param {Euler} euler - The Euler angles.
	* @param {boolean} [update=true] - Whether the internal `onChange` callback should be executed or not.
	* @return {Quaternion} A reference to this quaternion.
	*/
	setFromEuler(euler, update = true) {
		const x = euler._x, y = euler._y, z = euler._z, order = euler._order;
		const cos = Math.cos;
		const sin = Math.sin;
		const c1 = cos(x / 2);
		const c2 = cos(y / 2);
		const c3 = cos(z / 2);
		const s1 = sin(x / 2);
		const s2 = sin(y / 2);
		const s3 = sin(z / 2);
		switch (order) {
			case "XYZ":
				this._x = s1 * c2 * c3 + c1 * s2 * s3;
				this._y = c1 * s2 * c3 - s1 * c2 * s3;
				this._z = c1 * c2 * s3 + s1 * s2 * c3;
				this._w = c1 * c2 * c3 - s1 * s2 * s3;
				break;
			case "YXZ":
				this._x = s1 * c2 * c3 + c1 * s2 * s3;
				this._y = c1 * s2 * c3 - s1 * c2 * s3;
				this._z = c1 * c2 * s3 - s1 * s2 * c3;
				this._w = c1 * c2 * c3 + s1 * s2 * s3;
				break;
			case "ZXY":
				this._x = s1 * c2 * c3 - c1 * s2 * s3;
				this._y = c1 * s2 * c3 + s1 * c2 * s3;
				this._z = c1 * c2 * s3 + s1 * s2 * c3;
				this._w = c1 * c2 * c3 - s1 * s2 * s3;
				break;
			case "ZYX":
				this._x = s1 * c2 * c3 - c1 * s2 * s3;
				this._y = c1 * s2 * c3 + s1 * c2 * s3;
				this._z = c1 * c2 * s3 - s1 * s2 * c3;
				this._w = c1 * c2 * c3 + s1 * s2 * s3;
				break;
			case "YZX":
				this._x = s1 * c2 * c3 + c1 * s2 * s3;
				this._y = c1 * s2 * c3 + s1 * c2 * s3;
				this._z = c1 * c2 * s3 - s1 * s2 * c3;
				this._w = c1 * c2 * c3 - s1 * s2 * s3;
				break;
			case "XZY":
				this._x = s1 * c2 * c3 - c1 * s2 * s3;
				this._y = c1 * s2 * c3 - s1 * c2 * s3;
				this._z = c1 * c2 * s3 + s1 * s2 * c3;
				this._w = c1 * c2 * c3 + s1 * s2 * s3;
				break;
			default: warn("Quaternion: .setFromEuler() encountered an unknown order: " + order);
		}
		if (update === true) this._onChangeCallback();
		return this;
	}
	/**
	* Sets this quaternion from the given axis and angle.
	*
	* @param {Vector3} axis - The normalized axis.
	* @param {number} angle - The angle in radians.
	* @return {Quaternion} A reference to this quaternion.
	*/
	setFromAxisAngle(axis, angle) {
		const halfAngle = angle / 2, s = Math.sin(halfAngle);
		this._x = axis.x * s;
		this._y = axis.y * s;
		this._z = axis.z * s;
		this._w = Math.cos(halfAngle);
		this._onChangeCallback();
		return this;
	}
	/**
	* Sets this quaternion from the given rotation matrix.
	*
	* @param {Matrix4} m - A 4x4 matrix of which the upper 3x3 of matrix is a pure rotation matrix (i.e. unscaled).
	* @return {Quaternion} A reference to this quaternion.
	*/
	setFromRotationMatrix(m) {
		const te = m.elements, m11 = te[0], m12 = te[4], m13 = te[8], m21 = te[1], m22 = te[5], m23 = te[9], m31 = te[2], m32 = te[6], m33 = te[10], trace = m11 + m22 + m33;
		if (trace > 0) {
			const s = .5 / Math.sqrt(trace + 1);
			this._w = .25 / s;
			this._x = (m32 - m23) * s;
			this._y = (m13 - m31) * s;
			this._z = (m21 - m12) * s;
		} else if (m11 > m22 && m11 > m33) {
			const s = 2 * Math.sqrt(1 + m11 - m22 - m33);
			this._w = (m32 - m23) / s;
			this._x = .25 * s;
			this._y = (m12 + m21) / s;
			this._z = (m13 + m31) / s;
		} else if (m22 > m33) {
			const s = 2 * Math.sqrt(1 + m22 - m11 - m33);
			this._w = (m13 - m31) / s;
			this._x = (m12 + m21) / s;
			this._y = .25 * s;
			this._z = (m23 + m32) / s;
		} else {
			const s = 2 * Math.sqrt(1 + m33 - m11 - m22);
			this._w = (m21 - m12) / s;
			this._x = (m13 + m31) / s;
			this._y = (m23 + m32) / s;
			this._z = .25 * s;
		}
		this._onChangeCallback();
		return this;
	}
	/**
	* Sets this quaternion to the rotation required to rotate the direction vector
	* `vFrom` to the direction vector `vTo`.
	*
	* @param {Vector3} vFrom - The first (normalized) direction vector.
	* @param {Vector3} vTo - The second (normalized) direction vector.
	* @return {Quaternion} A reference to this quaternion.
	*/
	setFromUnitVectors(vFrom, vTo) {
		let r = vFrom.dot(vTo) + 1;
		if (r < 1e-8) {
			r = 0;
			if (Math.abs(vFrom.x) > Math.abs(vFrom.z)) {
				this._x = -vFrom.y;
				this._y = vFrom.x;
				this._z = 0;
				this._w = r;
			} else {
				this._x = 0;
				this._y = -vFrom.z;
				this._z = vFrom.y;
				this._w = r;
			}
		} else {
			this._x = vFrom.y * vTo.z - vFrom.z * vTo.y;
			this._y = vFrom.z * vTo.x - vFrom.x * vTo.z;
			this._z = vFrom.x * vTo.y - vFrom.y * vTo.x;
			this._w = r;
		}
		return this.normalize();
	}
	/**
	* Returns the angle between this quaternion and the given one in radians.
	*
	* @param {Quaternion} q - The quaternion to compute the angle with.
	* @return {number} The angle in radians.
	*/
	angleTo(q) {
		return 2 * Math.acos(Math.abs(clamp(this.dot(q), -1, 1)));
	}
	/**
	* Rotates this quaternion by a given angular step to the given quaternion.
	* The method ensures that the final quaternion will not overshoot `q`.
	*
	* @param {Quaternion} q - The target quaternion.
	* @param {number} step - The angular step in radians.
	* @return {Quaternion} A reference to this quaternion.
	*/
	rotateTowards(q, step) {
		const angle = this.angleTo(q);
		if (angle === 0) return this;
		const t = Math.min(1, step / angle);
		this.slerp(q, t);
		return this;
	}
	/**
	* Sets this quaternion to the identity quaternion; that is, to the
	* quaternion that represents "no rotation".
	*
	* @return {Quaternion} A reference to this quaternion.
	*/
	identity() {
		return this.set(0, 0, 0, 1);
	}
	/**
	* Inverts this quaternion via {@link Quaternion#conjugate}. The
	* quaternion is assumed to have unit length.
	*
	* @return {Quaternion} A reference to this quaternion.
	*/
	invert() {
		return this.conjugate();
	}
	/**
	* Returns the rotational conjugate of this quaternion. The conjugate of a
	* quaternion represents the same rotation in the opposite direction about
	* the rotational axis.
	*
	* @return {Quaternion} A reference to this quaternion.
	*/
	conjugate() {
		this._x *= -1;
		this._y *= -1;
		this._z *= -1;
		this._onChangeCallback();
		return this;
	}
	/**
	* Calculates the dot product of this quaternion and the given one.
	*
	* @param {Quaternion} v - The quaternion to compute the dot product with.
	* @return {number} The result of the dot product.
	*/
	dot(v) {
		return this._x * v._x + this._y * v._y + this._z * v._z + this._w * v._w;
	}
	/**
	* Computes the squared Euclidean length (straight-line length) of this quaternion,
	* considered as a 4 dimensional vector. This can be useful if you are comparing the
	* lengths of two quaternions, as this is a slightly more efficient calculation than
	* {@link Quaternion#length}.
	*
	* @return {number} The squared Euclidean length.
	*/
	lengthSq() {
		return this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w;
	}
	/**
	* Computes the Euclidean length (straight-line length) of this quaternion,
	* considered as a 4 dimensional vector.
	*
	* @return {number} The Euclidean length.
	*/
	length() {
		return Math.sqrt(this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w);
	}
	/**
	* Normalizes this quaternion - that is, calculated the quaternion that performs
	* the same rotation as this one, but has a length equal to `1`.
	*
	* @return {Quaternion} A reference to this quaternion.
	*/
	normalize() {
		let l = this.length();
		if (l === 0) {
			this._x = 0;
			this._y = 0;
			this._z = 0;
			this._w = 1;
		} else {
			l = 1 / l;
			this._x = this._x * l;
			this._y = this._y * l;
			this._z = this._z * l;
			this._w = this._w * l;
		}
		this._onChangeCallback();
		return this;
	}
	/**
	* Multiplies this quaternion by the given one.
	*
	* @param {Quaternion} q - The quaternion.
	* @return {Quaternion} A reference to this quaternion.
	*/
	multiply(q) {
		return this.multiplyQuaternions(this, q);
	}
	/**
	* Pre-multiplies this quaternion by the given one.
	*
	* @param {Quaternion} q - The quaternion.
	* @return {Quaternion} A reference to this quaternion.
	*/
	premultiply(q) {
		return this.multiplyQuaternions(q, this);
	}
	/**
	* Multiplies the given quaternions and stores the result in this instance.
	*
	* @param {Quaternion} a - The first quaternion.
	* @param {Quaternion} b - The second quaternion.
	* @return {Quaternion} A reference to this quaternion.
	*/
	multiplyQuaternions(a, b) {
		const qax = a._x, qay = a._y, qaz = a._z, qaw = a._w;
		const qbx = b._x, qby = b._y, qbz = b._z, qbw = b._w;
		this._x = qax * qbw + qaw * qbx + qay * qbz - qaz * qby;
		this._y = qay * qbw + qaw * qby + qaz * qbx - qax * qbz;
		this._z = qaz * qbw + qaw * qbz + qax * qby - qay * qbx;
		this._w = qaw * qbw - qax * qbx - qay * qby - qaz * qbz;
		this._onChangeCallback();
		return this;
	}
	/**
	* Performs a spherical linear interpolation between this quaternion and the target quaternion.
	*
	* @param {Quaternion} qb - The target quaternion.
	* @param {number} t - The interpolation factor. A value in the range `[0,1]` will interpolate. A value outside the range `[0,1]` will extrapolate.
	* @return {Quaternion} A reference to this quaternion.
	*/
	slerp(qb, t) {
		let x = qb._x, y = qb._y, z = qb._z, w = qb._w;
		let dot = this.dot(qb);
		if (dot < 0) {
			x = -x;
			y = -y;
			z = -z;
			w = -w;
			dot = -dot;
		}
		let s = 1 - t;
		if (dot < .9995) {
			const theta = Math.acos(dot);
			const sin = Math.sin(theta);
			s = Math.sin(s * theta) / sin;
			t = Math.sin(t * theta) / sin;
			this._x = this._x * s + x * t;
			this._y = this._y * s + y * t;
			this._z = this._z * s + z * t;
			this._w = this._w * s + w * t;
			this._onChangeCallback();
		} else {
			this._x = this._x * s + x * t;
			this._y = this._y * s + y * t;
			this._z = this._z * s + z * t;
			this._w = this._w * s + w * t;
			this.normalize();
		}
		return this;
	}
	/**
	* Performs a spherical linear interpolation between the given quaternions
	* and stores the result in this quaternion.
	*
	* @param {Quaternion} qa - The source quaternion.
	* @param {Quaternion} qb - The target quaternion.
	* @param {number} t - The interpolation factor in the closed interval `[0, 1]`.
	* @return {Quaternion} A reference to this quaternion.
	*/
	slerpQuaternions(qa, qb, t) {
		return this.copy(qa).slerp(qb, t);
	}
	/**
	* Sets this quaternion to a uniformly random, normalized quaternion.
	*
	* @return {Quaternion} A reference to this quaternion.
	*/
	random() {
		const theta1 = 2 * Math.PI * Math.random();
		const theta2 = 2 * Math.PI * Math.random();
		const x0 = Math.random();
		const r1 = Math.sqrt(1 - x0);
		const r2 = Math.sqrt(x0);
		return this.set(r1 * Math.sin(theta1), r1 * Math.cos(theta1), r2 * Math.sin(theta2), r2 * Math.cos(theta2));
	}
	/**
	* Returns `true` if this quaternion is equal with the given one.
	*
	* @param {Quaternion} quaternion - The quaternion to test for equality.
	* @return {boolean} Whether this quaternion is equal with the given one.
	*/
	equals(quaternion) {
		return quaternion._x === this._x && quaternion._y === this._y && quaternion._z === this._z && quaternion._w === this._w;
	}
	/**
	* Sets this quaternion's components from the given array.
	*
	* @param {Array<number>} array - An array holding the quaternion component values.
	* @param {number} [offset=0] - The offset into the array.
	* @return {Quaternion} A reference to this quaternion.
	*/
	fromArray(array, offset = 0) {
		this._x = array[offset];
		this._y = array[offset + 1];
		this._z = array[offset + 2];
		this._w = array[offset + 3];
		this._onChangeCallback();
		return this;
	}
	/**
	* Writes the components of this quaternion to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number>} [array=[]] - The target array holding the quaternion components.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number>} The quaternion components.
	*/
	toArray(array = [], offset = 0) {
		array[offset] = this._x;
		array[offset + 1] = this._y;
		array[offset + 2] = this._z;
		array[offset + 3] = this._w;
		return array;
	}
	/**
	* Sets the components of this quaternion from the given buffer attribute.
	*
	* @param {BufferAttribute} attribute - The buffer attribute holding quaternion data.
	* @param {number} index - The index into the attribute.
	* @return {Quaternion} A reference to this quaternion.
	*/
	fromBufferAttribute(attribute, index) {
		this._x = attribute.getX(index);
		this._y = attribute.getY(index);
		this._z = attribute.getZ(index);
		this._w = attribute.getW(index);
		this._onChangeCallback();
		return this;
	}
	/**
	* This methods defines the serialization result of this class. Returns the
	* numerical elements of this quaternion in an array of format `[x, y, z, w]`.
	*
	* @return {Array<number>} The serialized quaternion.
	*/
	toJSON() {
		return this.toArray();
	}
	_onChange(callback) {
		this._onChangeCallback = callback;
		return this;
	}
	_onChangeCallback() {}
	*[Symbol.iterator]() {
		yield this._x;
		yield this._y;
		yield this._z;
		yield this._w;
	}
};
/**
* Class representing a 3D vector. A 3D vector is an ordered triplet of numbers
* (labeled x, y and z), which can be used to represent a number of things, such as:
*
* - A point in 3D space.
* - A direction and length in 3D space. In three.js the length will
* always be the Euclidean distance(straight-line distance) from `(0, 0, 0)` to `(x, y, z)`
* and the direction is also measured from `(0, 0, 0)` towards `(x, y, z)`.
* - Any arbitrary ordered triplet of numbers.
*
* There are other things a 3D vector can be used to represent, such as
* momentum vectors and so on, however these are the most
* common uses in three.js.
*
* Iterating through a vector instance will yield its components `(x, y, z)` in
* the corresponding order.
* ```js
* const a = new THREE.Vector3( 0, 1, 0 );
*
* //no arguments; will be initialised to (0, 0, 0)
* const b = new THREE.Vector3( );
*
* const d = a.distanceTo( b );
* ```
*/
var Vector3 = class {
	static {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.prototype.isVector3 = true;
	}
	/**
	* Constructs a new 3D vector.
	*
	* @param {number} [x=0] - The x value of this vector.
	* @param {number} [y=0] - The y value of this vector.
	* @param {number} [z=0] - The z value of this vector.
	*/
	constructor(x = 0, y = 0, z = 0) {
		/**
		* The x value of this vector.
		*
		* @type {number}
		*/
		this.x = x;
		/**
		* The y value of this vector.
		*
		* @type {number}
		*/
		this.y = y;
		/**
		* The z value of this vector.
		*
		* @type {number}
		*/
		this.z = z;
	}
	/**
	* Sets the vector components.
	*
	* @param {number} x - The value of the x component.
	* @param {number} y - The value of the y component.
	* @param {number} z - The value of the z component.
	* @return {Vector3} A reference to this vector.
	*/
	set(x, y, z) {
		if (z === void 0) z = this.z;
		this.x = x;
		this.y = y;
		this.z = z;
		return this;
	}
	/**
	* Sets the vector components to the same value.
	*
	* @param {number} scalar - The value to set for all vector components.
	* @return {Vector3} A reference to this vector.
	*/
	setScalar(scalar) {
		this.x = scalar;
		this.y = scalar;
		this.z = scalar;
		return this;
	}
	/**
	* Sets the vector's x component to the given value.
	*
	* @param {number} x - The value to set.
	* @return {Vector3} A reference to this vector.
	*/
	setX(x) {
		this.x = x;
		return this;
	}
	/**
	* Sets the vector's y component to the given value.
	*
	* @param {number} y - The value to set.
	* @return {Vector3} A reference to this vector.
	*/
	setY(y) {
		this.y = y;
		return this;
	}
	/**
	* Sets the vector's z component to the given value.
	*
	* @param {number} z - The value to set.
	* @return {Vector3} A reference to this vector.
	*/
	setZ(z) {
		this.z = z;
		return this;
	}
	/**
	* Allows to set a vector component with an index.
	*
	* @param {number} index - The component index. `0` equals to x, `1` equals to y, `2` equals to z.
	* @param {number} value - The value to set.
	* @return {Vector3} A reference to this vector.
	*/
	setComponent(index, value) {
		switch (index) {
			case 0:
				this.x = value;
				break;
			case 1:
				this.y = value;
				break;
			case 2:
				this.z = value;
				break;
			default: throw new Error("THREE.Vector3: index is out of range: " + index);
		}
		return this;
	}
	/**
	* Returns the value of the vector component which matches the given index.
	*
	* @param {number} index - The component index. `0` equals to x, `1` equals to y, `2` equals to z.
	* @return {number} A vector component value.
	*/
	getComponent(index) {
		switch (index) {
			case 0: return this.x;
			case 1: return this.y;
			case 2: return this.z;
			default: throw new Error("THREE.Vector3: index is out of range: " + index);
		}
	}
	/**
	* Returns a new vector with copied values from this instance.
	*
	* @return {Vector3} A clone of this instance.
	*/
	clone() {
		return new this.constructor(this.x, this.y, this.z);
	}
	/**
	* Copies the values of the given vector to this instance.
	*
	* @param {Vector3} v - The vector to copy.
	* @return {Vector3} A reference to this vector.
	*/
	copy(v) {
		this.x = v.x;
		this.y = v.y;
		this.z = v.z;
		return this;
	}
	/**
	* Adds the given vector to this instance.
	*
	* @param {Vector3} v - The vector to add.
	* @return {Vector3} A reference to this vector.
	*/
	add(v) {
		this.x += v.x;
		this.y += v.y;
		this.z += v.z;
		return this;
	}
	/**
	* Adds the given scalar value to all components of this instance.
	*
	* @param {number} s - The scalar to add.
	* @return {Vector3} A reference to this vector.
	*/
	addScalar(s) {
		this.x += s;
		this.y += s;
		this.z += s;
		return this;
	}
	/**
	* Adds the given vectors and stores the result in this instance.
	*
	* @param {Vector3} a - The first vector.
	* @param {Vector3} b - The second vector.
	* @return {Vector3} A reference to this vector.
	*/
	addVectors(a, b) {
		this.x = a.x + b.x;
		this.y = a.y + b.y;
		this.z = a.z + b.z;
		return this;
	}
	/**
	* Adds the given vector scaled by the given factor to this instance.
	*
	* @param {Vector3|Vector4} v - The vector.
	* @param {number} s - The factor that scales `v`.
	* @return {Vector3} A reference to this vector.
	*/
	addScaledVector(v, s) {
		this.x += v.x * s;
		this.y += v.y * s;
		this.z += v.z * s;
		return this;
	}
	/**
	* Subtracts the given vector from this instance.
	*
	* @param {Vector3} v - The vector to subtract.
	* @return {Vector3} A reference to this vector.
	*/
	sub(v) {
		this.x -= v.x;
		this.y -= v.y;
		this.z -= v.z;
		return this;
	}
	/**
	* Subtracts the given scalar value from all components of this instance.
	*
	* @param {number} s - The scalar to subtract.
	* @return {Vector3} A reference to this vector.
	*/
	subScalar(s) {
		this.x -= s;
		this.y -= s;
		this.z -= s;
		return this;
	}
	/**
	* Subtracts the given vectors and stores the result in this instance.
	*
	* @param {Vector3} a - The first vector.
	* @param {Vector3} b - The second vector.
	* @return {Vector3} A reference to this vector.
	*/
	subVectors(a, b) {
		this.x = a.x - b.x;
		this.y = a.y - b.y;
		this.z = a.z - b.z;
		return this;
	}
	/**
	* Multiplies the given vector with this instance.
	*
	* @param {Vector3} v - The vector to multiply.
	* @return {Vector3} A reference to this vector.
	*/
	multiply(v) {
		this.x *= v.x;
		this.y *= v.y;
		this.z *= v.z;
		return this;
	}
	/**
	* Multiplies the given scalar value with all components of this instance.
	*
	* @param {number} scalar - The scalar to multiply.
	* @return {Vector3} A reference to this vector.
	*/
	multiplyScalar(scalar) {
		this.x *= scalar;
		this.y *= scalar;
		this.z *= scalar;
		return this;
	}
	/**
	* Multiplies the given vectors and stores the result in this instance.
	*
	* @param {Vector3} a - The first vector.
	* @param {Vector3} b - The second vector.
	* @return {Vector3} A reference to this vector.
	*/
	multiplyVectors(a, b) {
		this.x = a.x * b.x;
		this.y = a.y * b.y;
		this.z = a.z * b.z;
		return this;
	}
	/**
	* Applies the given Euler rotation to this vector.
	*
	* @param {Euler} euler - The Euler angles.
	* @return {Vector3} A reference to this vector.
	*/
	applyEuler(euler) {
		return this.applyQuaternion(_quaternion$5.setFromEuler(euler));
	}
	/**
	* Applies a rotation specified by an axis and an angle to this vector.
	*
	* @param {Vector3} axis - A normalized vector representing the rotation axis.
	* @param {number} angle - The angle in radians.
	* @return {Vector3} A reference to this vector.
	*/
	applyAxisAngle(axis, angle) {
		return this.applyQuaternion(_quaternion$5.setFromAxisAngle(axis, angle));
	}
	/**
	* Multiplies this vector with the given 3x3 matrix.
	*
	* @param {Matrix3} m - The 3x3 matrix.
	* @return {Vector3} A reference to this vector.
	*/
	applyMatrix3(m) {
		const x = this.x, y = this.y, z = this.z;
		const e = m.elements;
		this.x = e[0] * x + e[3] * y + e[6] * z;
		this.y = e[1] * x + e[4] * y + e[7] * z;
		this.z = e[2] * x + e[5] * y + e[8] * z;
		return this;
	}
	/**
	* Multiplies this vector by the given normal matrix and normalizes
	* the result.
	*
	* @param {Matrix3} m - The normal matrix.
	* @return {Vector3} A reference to this vector.
	*/
	applyNormalMatrix(m) {
		return this.applyMatrix3(m).normalize();
	}
	/**
	* Multiplies this vector (with an implicit 1 in the 4th dimension) by m, and
	* divides by perspective.
	*
	* @param {Matrix4} m - The matrix to apply.
	* @return {Vector3} A reference to this vector.
	*/
	applyMatrix4(m) {
		const x = this.x, y = this.y, z = this.z;
		const e = m.elements;
		const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
		this.x = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w;
		this.y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w;
		this.z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
		return this;
	}
	/**
	* Applies the given Quaternion to this vector.
	*
	* @param {Quaternion} q - The Quaternion.
	* @return {Vector3} A reference to this vector.
	*/
	applyQuaternion(q) {
		const vx = this.x, vy = this.y, vz = this.z;
		const qx = q.x, qy = q.y, qz = q.z, qw = q.w;
		const tx = 2 * (qy * vz - qz * vy);
		const ty = 2 * (qz * vx - qx * vz);
		const tz = 2 * (qx * vy - qy * vx);
		this.x = vx + qw * tx + qy * tz - qz * ty;
		this.y = vy + qw * ty + qz * tx - qx * tz;
		this.z = vz + qw * tz + qx * ty - qy * tx;
		return this;
	}
	/**
	* Projects this vector from world space into the camera's normalized
	* device coordinate (NDC) space.
	*
	* @param {Camera} camera - The camera.
	* @return {Vector3} A reference to this vector.
	*/
	project(camera) {
		return this.applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
	}
	/**
	* Unprojects this vector from the camera's normalized device coordinate (NDC)
	* space into world space.
	*
	* @param {Camera} camera - The camera.
	* @return {Vector3} A reference to this vector.
	*/
	unproject(camera) {
		return this.applyMatrix4(camera.projectionMatrixInverse).applyMatrix4(camera.matrixWorld);
	}
	/**
	* Transforms this vector by the upper left 3x3 sub-matrix of the given 4x4 matrix,
	* and normalizes the result.
	*
	* @param {Matrix4} m - The matrix.
	* @return {Vector3} A reference to this vector.
	*/
	transformDirection(m) {
		const x = this.x, y = this.y, z = this.z;
		const e = m.elements;
		this.x = e[0] * x + e[4] * y + e[8] * z;
		this.y = e[1] * x + e[5] * y + e[9] * z;
		this.z = e[2] * x + e[6] * y + e[10] * z;
		return this.normalize();
	}
	/**
	* Divides this instance by the given vector.
	*
	* @param {Vector3} v - The vector to divide.
	* @return {Vector3} A reference to this vector.
	*/
	divide(v) {
		this.x /= v.x;
		this.y /= v.y;
		this.z /= v.z;
		return this;
	}
	/**
	* Divides this vector by the given scalar.
	*
	* @param {number} scalar - The scalar to divide.
	* @return {Vector3} A reference to this vector.
	*/
	divideScalar(scalar) {
		return this.multiplyScalar(1 / scalar);
	}
	/**
	* If this vector's x, y or z value is greater than the given vector's x, y or z
	* value, replace that value with the corresponding min value.
	*
	* @param {Vector3} v - The vector.
	* @return {Vector3} A reference to this vector.
	*/
	min(v) {
		this.x = Math.min(this.x, v.x);
		this.y = Math.min(this.y, v.y);
		this.z = Math.min(this.z, v.z);
		return this;
	}
	/**
	* If this vector's x, y or z value is less than the given vector's x, y or z
	* value, replace that value with the corresponding max value.
	*
	* @param {Vector3} v - The vector.
	* @return {Vector3} A reference to this vector.
	*/
	max(v) {
		this.x = Math.max(this.x, v.x);
		this.y = Math.max(this.y, v.y);
		this.z = Math.max(this.z, v.z);
		return this;
	}
	/**
	* If this vector's x, y or z value is greater than the max vector's x, y or z
	* value, it is replaced by the corresponding value.
	* If this vector's x, y or z value is less than the min vector's x, y or z value,
	* it is replaced by the corresponding value.
	*
	* @param {Vector3} min - The minimum x, y and z values.
	* @param {Vector3} max - The maximum x, y and z values in the desired range.
	* @return {Vector3} A reference to this vector.
	*/
	clamp(min, max) {
		this.x = clamp(this.x, min.x, max.x);
		this.y = clamp(this.y, min.y, max.y);
		this.z = clamp(this.z, min.z, max.z);
		return this;
	}
	/**
	* If this vector's x, y or z values are greater than the max value, they are
	* replaced by the max value.
	* If this vector's x, y or z values are less than the min value, they are
	* replaced by the min value.
	*
	* @param {number} minVal - The minimum value the components will be clamped to.
	* @param {number} maxVal - The maximum value the components will be clamped to.
	* @return {Vector3} A reference to this vector.
	*/
	clampScalar(minVal, maxVal) {
		this.x = clamp(this.x, minVal, maxVal);
		this.y = clamp(this.y, minVal, maxVal);
		this.z = clamp(this.z, minVal, maxVal);
		return this;
	}
	/**
	* If this vector's length is greater than the max value, it is replaced by
	* the max value.
	* If this vector's length is less than the min value, it is replaced by the
	* min value.
	*
	* @param {number} min - The minimum value the vector length will be clamped to.
	* @param {number} max - The maximum value the vector length will be clamped to.
	* @return {Vector3} A reference to this vector.
	*/
	clampLength(min, max) {
		const length = this.length();
		return this.divideScalar(length || 1).multiplyScalar(clamp(length, min, max));
	}
	/**
	* The components of this vector are rounded down to the nearest integer value.
	*
	* @return {Vector3} A reference to this vector.
	*/
	floor() {
		this.x = Math.floor(this.x);
		this.y = Math.floor(this.y);
		this.z = Math.floor(this.z);
		return this;
	}
	/**
	* The components of this vector are rounded up to the nearest integer value.
	*
	* @return {Vector3} A reference to this vector.
	*/
	ceil() {
		this.x = Math.ceil(this.x);
		this.y = Math.ceil(this.y);
		this.z = Math.ceil(this.z);
		return this;
	}
	/**
	* The components of this vector are rounded to the nearest integer value
	*
	* @return {Vector3} A reference to this vector.
	*/
	round() {
		this.x = Math.round(this.x);
		this.y = Math.round(this.y);
		this.z = Math.round(this.z);
		return this;
	}
	/**
	* The components of this vector are rounded towards zero (up if negative,
	* down if positive) to an integer value.
	*
	* @return {Vector3} A reference to this vector.
	*/
	roundToZero() {
		this.x = Math.trunc(this.x);
		this.y = Math.trunc(this.y);
		this.z = Math.trunc(this.z);
		return this;
	}
	/**
	* Inverts this vector - i.e. sets x = -x, y = -y and z = -z.
	*
	* @return {Vector3} A reference to this vector.
	*/
	negate() {
		this.x = -this.x;
		this.y = -this.y;
		this.z = -this.z;
		return this;
	}
	/**
	* Calculates the dot product of the given vector with this instance.
	*
	* @param {Vector3} v - The vector to compute the dot product with.
	* @return {number} The result of the dot product.
	*/
	dot(v) {
		return this.x * v.x + this.y * v.y + this.z * v.z;
	}
	/**
	* Computes the square of the Euclidean length (straight-line length) from
	* (0, 0, 0) to (x, y, z). If you are comparing the lengths of vectors, you should
	* compare the length squared instead as it is slightly more efficient to calculate.
	*
	* @return {number} The square length of this vector.
	*/
	lengthSq() {
		return this.x * this.x + this.y * this.y + this.z * this.z;
	}
	/**
	* Computes the  Euclidean length (straight-line length) from (0, 0, 0) to (x, y, z).
	*
	* @return {number} The length of this vector.
	*/
	length() {
		return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
	}
	/**
	* Computes the Manhattan length of this vector.
	*
	* @return {number} The length of this vector.
	*/
	manhattanLength() {
		return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z);
	}
	/**
	* Converts this vector to a unit vector - that is, sets it equal to a vector
	* with the same direction as this one, but with a vector length of `1`.
	*
	* @return {Vector3} A reference to this vector.
	*/
	normalize() {
		return this.divideScalar(this.length() || 1);
	}
	/**
	* Sets this vector to a vector with the same direction as this one, but
	* with the specified length.
	*
	* @param {number} length - The new length of this vector.
	* @return {Vector3} A reference to this vector.
	*/
	setLength(length) {
		return this.normalize().multiplyScalar(length);
	}
	/**
	* Linearly interpolates between the given vector and this instance, where
	* alpha is the percent distance along the line - alpha = 0 will be this
	* vector, and alpha = 1 will be the given one.
	*
	* @param {Vector3} v - The vector to interpolate towards.
	* @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
	* @return {Vector3} A reference to this vector.
	*/
	lerp(v, alpha) {
		this.x += (v.x - this.x) * alpha;
		this.y += (v.y - this.y) * alpha;
		this.z += (v.z - this.z) * alpha;
		return this;
	}
	/**
	* Linearly interpolates between the given vectors, where alpha is the percent
	* distance along the line - alpha = 0 will be first vector, and alpha = 1 will
	* be the second one. The result is stored in this instance.
	*
	* @param {Vector3} v1 - The first vector.
	* @param {Vector3} v2 - The second vector.
	* @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
	* @return {Vector3} A reference to this vector.
	*/
	lerpVectors(v1, v2, alpha) {
		this.x = v1.x + (v2.x - v1.x) * alpha;
		this.y = v1.y + (v2.y - v1.y) * alpha;
		this.z = v1.z + (v2.z - v1.z) * alpha;
		return this;
	}
	/**
	* Calculates the cross product of the given vector with this instance.
	*
	* @param {Vector3} v - The vector to compute the cross product with.
	* @return {Vector3} The result of the cross product.
	*/
	cross(v) {
		return this.crossVectors(this, v);
	}
	/**
	* Calculates the cross product of the given vectors and stores the result
	* in this instance.
	*
	* @param {Vector3} a - The first vector.
	* @param {Vector3} b - The second vector.
	* @return {Vector3} A reference to this vector.
	*/
	crossVectors(a, b) {
		const ax = a.x, ay = a.y, az = a.z;
		const bx = b.x, by = b.y, bz = b.z;
		this.x = ay * bz - az * by;
		this.y = az * bx - ax * bz;
		this.z = ax * by - ay * bx;
		return this;
	}
	/**
	* Projects this vector onto the given one.
	*
	* @param {Vector3} v - The vector to project to.
	* @return {Vector3} A reference to this vector.
	*/
	projectOnVector(v) {
		const denominator = v.lengthSq();
		if (denominator === 0) return this.set(0, 0, 0);
		const scalar = v.dot(this) / denominator;
		return this.copy(v).multiplyScalar(scalar);
	}
	/**
	* Projects this vector onto a plane by subtracting this
	* vector projected onto the plane's normal from this vector.
	*
	* @param {Vector3} planeNormal - The plane normal.
	* @return {Vector3} A reference to this vector.
	*/
	projectOnPlane(planeNormal) {
		_vector$c.copy(this).projectOnVector(planeNormal);
		return this.sub(_vector$c);
	}
	/**
	* Reflects this vector off a plane orthogonal to the given normal vector.
	*
	* @param {Vector3} normal - The (normalized) normal vector.
	* @return {Vector3} A reference to this vector.
	*/
	reflect(normal) {
		return this.sub(_vector$c.copy(normal).multiplyScalar(2 * this.dot(normal)));
	}
	/**
	* Returns the angle between the given vector and this instance in radians.
	*
	* @param {Vector3} v - The vector to compute the angle with.
	* @return {number} The angle in radians.
	*/
	angleTo(v) {
		const denominator = Math.sqrt(this.lengthSq() * v.lengthSq());
		if (denominator === 0) return Math.PI / 2;
		const theta = this.dot(v) / denominator;
		return Math.acos(clamp(theta, -1, 1));
	}
	/**
	* Computes the distance from the given vector to this instance.
	*
	* @param {Vector3} v - The vector to compute the distance to.
	* @return {number} The distance.
	*/
	distanceTo(v) {
		return Math.sqrt(this.distanceToSquared(v));
	}
	/**
	* Computes the squared distance from the given vector to this instance.
	* If you are just comparing the distance with another distance, you should compare
	* the distance squared instead as it is slightly more efficient to calculate.
	*
	* @param {Vector3} v - The vector to compute the squared distance to.
	* @return {number} The squared distance.
	*/
	distanceToSquared(v) {
		const dx = this.x - v.x, dy = this.y - v.y, dz = this.z - v.z;
		return dx * dx + dy * dy + dz * dz;
	}
	/**
	* Computes the Manhattan distance from the given vector to this instance.
	*
	* @param {Vector3} v - The vector to compute the Manhattan distance to.
	* @return {number} The Manhattan distance.
	*/
	manhattanDistanceTo(v) {
		return Math.abs(this.x - v.x) + Math.abs(this.y - v.y) + Math.abs(this.z - v.z);
	}
	/**
	* Sets the vector components from the given spherical coordinates.
	*
	* @param {Spherical} s - The spherical coordinates.
	* @return {Vector3} A reference to this vector.
	*/
	setFromSpherical(s) {
		return this.setFromSphericalCoords(s.radius, s.phi, s.theta);
	}
	/**
	* Sets the vector components from the given spherical coordinates.
	*
	* @param {number} radius - The radius.
	* @param {number} phi - The phi angle in radians.
	* @param {number} theta - The theta angle in radians.
	* @return {Vector3} A reference to this vector.
	*/
	setFromSphericalCoords(radius, phi, theta) {
		const sinPhiRadius = Math.sin(phi) * radius;
		this.x = sinPhiRadius * Math.sin(theta);
		this.y = Math.cos(phi) * radius;
		this.z = sinPhiRadius * Math.cos(theta);
		return this;
	}
	/**
	* Sets the vector components from the given cylindrical coordinates.
	*
	* @param {Cylindrical} c - The cylindrical coordinates.
	* @return {Vector3} A reference to this vector.
	*/
	setFromCylindrical(c) {
		return this.setFromCylindricalCoords(c.radius, c.theta, c.y);
	}
	/**
	* Sets the vector components from the given cylindrical coordinates.
	*
	* @param {number} radius - The radius.
	* @param {number} theta - The theta angle in radians.
	* @param {number} y - The y value.
	* @return {Vector3} A reference to this vector.
	*/
	setFromCylindricalCoords(radius, theta, y) {
		this.x = radius * Math.sin(theta);
		this.y = y;
		this.z = radius * Math.cos(theta);
		return this;
	}
	/**
	* Sets the vector components to the position elements of the
	* given transformation matrix.
	*
	* @param {Matrix4} m - The 4x4 matrix.
	* @return {Vector3} A reference to this vector.
	*/
	setFromMatrixPosition(m) {
		const e = m.elements;
		this.x = e[12];
		this.y = e[13];
		this.z = e[14];
		return this;
	}
	/**
	* Sets the vector components to the scale elements of the
	* given transformation matrix.
	*
	* @param {Matrix4} m - The 4x4 matrix.
	* @return {Vector3} A reference to this vector.
	*/
	setFromMatrixScale(m) {
		const sx = this.setFromMatrixColumn(m, 0).length();
		const sy = this.setFromMatrixColumn(m, 1).length();
		const sz = this.setFromMatrixColumn(m, 2).length();
		this.x = sx;
		this.y = sy;
		this.z = sz;
		return this;
	}
	/**
	* Sets the vector components from the specified matrix column.
	*
	* @param {Matrix4} m - The 4x4 matrix.
	* @param {number} index - The column index.
	* @return {Vector3} A reference to this vector.
	*/
	setFromMatrixColumn(m, index) {
		return this.fromArray(m.elements, index * 4);
	}
	/**
	* Sets the vector components from the specified matrix column.
	*
	* @param {Matrix3} m - The 3x3 matrix.
	* @param {number} index - The column index.
	* @return {Vector3} A reference to this vector.
	*/
	setFromMatrix3Column(m, index) {
		return this.fromArray(m.elements, index * 3);
	}
	/**
	* Sets the vector components from the given Euler angles.
	*
	* @param {Euler} e - The Euler angles to set.
	* @return {Vector3} A reference to this vector.
	*/
	setFromEuler(e) {
		this.x = e._x;
		this.y = e._y;
		this.z = e._z;
		return this;
	}
	/**
	* Sets the vector components from the RGB components of the
	* given color.
	*
	* @param {Color} c - The color to set.
	* @return {Vector3} A reference to this vector.
	*/
	setFromColor(c) {
		this.x = c.r;
		this.y = c.g;
		this.z = c.b;
		return this;
	}
	/**
	* Returns `true` if this vector is equal with the given one.
	*
	* @param {Vector3} v - The vector to test for equality.
	* @return {boolean} Whether this vector is equal with the given one.
	*/
	equals(v) {
		return v.x === this.x && v.y === this.y && v.z === this.z;
	}
	/**
	* Sets this vector's x value to be `array[ offset ]`, y value to be `array[ offset + 1 ]`
	* and z value to be `array[ offset + 2 ]`.
	*
	* @param {Array<number>} array - An array holding the vector component values.
	* @param {number} [offset=0] - The offset into the array.
	* @return {Vector3} A reference to this vector.
	*/
	fromArray(array, offset = 0) {
		this.x = array[offset];
		this.y = array[offset + 1];
		this.z = array[offset + 2];
		return this;
	}
	/**
	* Writes the components of this vector to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number>} [array=[]] - The target array holding the vector components.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number>} The vector components.
	*/
	toArray(array = [], offset = 0) {
		array[offset] = this.x;
		array[offset + 1] = this.y;
		array[offset + 2] = this.z;
		return array;
	}
	/**
	* Sets the components of this vector from the given buffer attribute.
	*
	* @param {BufferAttribute} attribute - The buffer attribute holding vector data.
	* @param {number} index - The index into the attribute.
	* @return {Vector3} A reference to this vector.
	*/
	fromBufferAttribute(attribute, index) {
		this.x = attribute.getX(index);
		this.y = attribute.getY(index);
		this.z = attribute.getZ(index);
		return this;
	}
	/**
	* Sets each component of this vector to a pseudo-random value between `0` and
	* `1`, excluding `1`.
	*
	* @return {Vector3} A reference to this vector.
	*/
	random() {
		this.x = Math.random();
		this.y = Math.random();
		this.z = Math.random();
		return this;
	}
	/**
	* Sets this vector to a uniformly random point on a unit sphere.
	*
	* @return {Vector3} A reference to this vector.
	*/
	randomDirection() {
		const theta = Math.random() * Math.PI * 2;
		const u = Math.random() * 2 - 1;
		const c = Math.sqrt(1 - u * u);
		this.x = c * Math.cos(theta);
		this.y = u;
		this.z = c * Math.sin(theta);
		return this;
	}
	*[Symbol.iterator]() {
		yield this.x;
		yield this.y;
		yield this.z;
	}
};
const _vector$c = /*@__PURE__*/ new Vector3();
const _quaternion$5 = /*@__PURE__*/ new Quaternion();
/**
* Represents a 3x3 matrix.
*
* A Note on Row-Major and Column-Major Ordering:
*
* The constructor and {@link Matrix3#set} method take arguments in
* [row-major](https://en.wikipedia.org/wiki/Row-_and_column-major_order#Column-major_order)
* order, while internally they are stored in the {@link Matrix3#elements} array in column-major order.
* This means that calling:
* ```js
* const m = new THREE.Matrix();
* m.set( 11, 12, 13,
*        21, 22, 23,
*        31, 32, 33 );
* ```
* will result in the elements array containing:
* ```js
* m.elements = [ 11, 21, 31,
*                12, 22, 32,
*                13, 23, 33 ];
* ```
* and internally all calculations are performed using column-major ordering.
* However, as the actual ordering makes no difference mathematically and
* most people are used to thinking about matrices in row-major order, the
* three.js documentation shows matrices in row-major order. Just bear in
* mind that if you are reading the source code, you'll have to take the
* transpose of any matrices outlined here to make sense of the calculations.
*/
var Matrix3 = class {
	static {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.prototype.isMatrix3 = true;
	}
	/**
	* Constructs a new 3x3 matrix. The arguments are supposed to be
	* in row-major order. If no arguments are provided, the constructor
	* initializes the matrix as an identity matrix.
	*
	* @param {number} [n11] - 1-1 matrix element.
	* @param {number} [n12] - 1-2 matrix element.
	* @param {number} [n13] - 1-3 matrix element.
	* @param {number} [n21] - 2-1 matrix element.
	* @param {number} [n22] - 2-2 matrix element.
	* @param {number} [n23] - 2-3 matrix element.
	* @param {number} [n31] - 3-1 matrix element.
	* @param {number} [n32] - 3-2 matrix element.
	* @param {number} [n33] - 3-3 matrix element.
	*/
	constructor(n11, n12, n13, n21, n22, n23, n31, n32, n33) {
		/**
		* A column-major list of matrix values.
		*
		* @type {Array<number>}
		*/
		this.elements = [
			1,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			1
		];
		if (n11 !== void 0) this.set(n11, n12, n13, n21, n22, n23, n31, n32, n33);
	}
	/**
	* Sets the elements of the matrix.The arguments are supposed to be
	* in row-major order.
	*
	* @param {number} [n11] - 1-1 matrix element.
	* @param {number} [n12] - 1-2 matrix element.
	* @param {number} [n13] - 1-3 matrix element.
	* @param {number} [n21] - 2-1 matrix element.
	* @param {number} [n22] - 2-2 matrix element.
	* @param {number} [n23] - 2-3 matrix element.
	* @param {number} [n31] - 3-1 matrix element.
	* @param {number} [n32] - 3-2 matrix element.
	* @param {number} [n33] - 3-3 matrix element.
	* @return {Matrix3} A reference to this matrix.
	*/
	set(n11, n12, n13, n21, n22, n23, n31, n32, n33) {
		const te = this.elements;
		te[0] = n11;
		te[1] = n21;
		te[2] = n31;
		te[3] = n12;
		te[4] = n22;
		te[5] = n32;
		te[6] = n13;
		te[7] = n23;
		te[8] = n33;
		return this;
	}
	/**
	* Sets this matrix to the 3x3 identity matrix.
	*
	* @return {Matrix3} A reference to this matrix.
	*/
	identity() {
		this.set(1, 0, 0, 0, 1, 0, 0, 0, 1);
		return this;
	}
	/**
	* Copies the values of the given matrix to this instance.
	*
	* @param {Matrix3} m - The matrix to copy.
	* @return {Matrix3} A reference to this matrix.
	*/
	copy(m) {
		const te = this.elements;
		const me = m.elements;
		te[0] = me[0];
		te[1] = me[1];
		te[2] = me[2];
		te[3] = me[3];
		te[4] = me[4];
		te[5] = me[5];
		te[6] = me[6];
		te[7] = me[7];
		te[8] = me[8];
		return this;
	}
	/**
	* Extracts the basis of this matrix into the three axis vectors provided.
	*
	* @param {Vector3} xAxis - The basis's x axis.
	* @param {Vector3} yAxis - The basis's y axis.
	* @param {Vector3} zAxis - The basis's z axis.
	* @return {Matrix3} A reference to this matrix.
	*/
	extractBasis(xAxis, yAxis, zAxis) {
		xAxis.setFromMatrix3Column(this, 0);
		yAxis.setFromMatrix3Column(this, 1);
		zAxis.setFromMatrix3Column(this, 2);
		return this;
	}
	/**
	* Set this matrix to the upper 3x3 matrix of the given 4x4 matrix.
	*
	* @param {Matrix4} m - The 4x4 matrix.
	* @return {Matrix3} A reference to this matrix.
	*/
	setFromMatrix4(m) {
		const me = m.elements;
		this.set(me[0], me[4], me[8], me[1], me[5], me[9], me[2], me[6], me[10]);
		return this;
	}
	/**
	* Post-multiplies this matrix by the given 3x3 matrix.
	*
	* @param {Matrix3} m - The matrix to multiply with.
	* @return {Matrix3} A reference to this matrix.
	*/
	multiply(m) {
		return this.multiplyMatrices(this, m);
	}
	/**
	* Pre-multiplies this matrix by the given 3x3 matrix.
	*
	* @param {Matrix3} m - The matrix to multiply with.
	* @return {Matrix3} A reference to this matrix.
	*/
	premultiply(m) {
		return this.multiplyMatrices(m, this);
	}
	/**
	* Multiples the given 3x3 matrices and stores the result
	* in this matrix.
	*
	* @param {Matrix3} a - The first matrix.
	* @param {Matrix3} b - The second matrix.
	* @return {Matrix3} A reference to this matrix.
	*/
	multiplyMatrices(a, b) {
		const ae = a.elements;
		const be = b.elements;
		const te = this.elements;
		const a11 = ae[0], a12 = ae[3], a13 = ae[6];
		const a21 = ae[1], a22 = ae[4], a23 = ae[7];
		const a31 = ae[2], a32 = ae[5], a33 = ae[8];
		const b11 = be[0], b12 = be[3], b13 = be[6];
		const b21 = be[1], b22 = be[4], b23 = be[7];
		const b31 = be[2], b32 = be[5], b33 = be[8];
		te[0] = a11 * b11 + a12 * b21 + a13 * b31;
		te[3] = a11 * b12 + a12 * b22 + a13 * b32;
		te[6] = a11 * b13 + a12 * b23 + a13 * b33;
		te[1] = a21 * b11 + a22 * b21 + a23 * b31;
		te[4] = a21 * b12 + a22 * b22 + a23 * b32;
		te[7] = a21 * b13 + a22 * b23 + a23 * b33;
		te[2] = a31 * b11 + a32 * b21 + a33 * b31;
		te[5] = a31 * b12 + a32 * b22 + a33 * b32;
		te[8] = a31 * b13 + a32 * b23 + a33 * b33;
		return this;
	}
	/**
	* Multiplies every component of the matrix by the given scalar.
	*
	* @param {number} s - The scalar.
	* @return {Matrix3} A reference to this matrix.
	*/
	multiplyScalar(s) {
		const te = this.elements;
		te[0] *= s;
		te[3] *= s;
		te[6] *= s;
		te[1] *= s;
		te[4] *= s;
		te[7] *= s;
		te[2] *= s;
		te[5] *= s;
		te[8] *= s;
		return this;
	}
	/**
	* Computes and returns the determinant of this matrix.
	*
	* @return {number} The determinant.
	*/
	determinant() {
		const te = this.elements;
		const a = te[0], b = te[1], c = te[2], d = te[3], e = te[4], f = te[5], g = te[6], h = te[7], i = te[8];
		return a * e * i - a * f * h - b * d * i + b * f * g + c * d * h - c * e * g;
	}
	/**
	* Inverts this matrix, using the [analytic method](https://en.wikipedia.org/wiki/Invertible_matrix#Analytic_solution).
	* You can not invert with a determinant of zero. If you attempt this, the method produces
	* a zero matrix instead.
	*
	* @return {Matrix3} A reference to this matrix.
	*/
	invert() {
		const te = this.elements, n11 = te[0], n21 = te[1], n31 = te[2], n12 = te[3], n22 = te[4], n32 = te[5], n13 = te[6], n23 = te[7], n33 = te[8], t11 = n33 * n22 - n32 * n23, t12 = n32 * n13 - n33 * n12, t13 = n23 * n12 - n22 * n13, det = n11 * t11 + n21 * t12 + n31 * t13;
		if (det === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0);
		const detInv = 1 / det;
		te[0] = t11 * detInv;
		te[1] = (n31 * n23 - n33 * n21) * detInv;
		te[2] = (n32 * n21 - n31 * n22) * detInv;
		te[3] = t12 * detInv;
		te[4] = (n33 * n11 - n31 * n13) * detInv;
		te[5] = (n31 * n12 - n32 * n11) * detInv;
		te[6] = t13 * detInv;
		te[7] = (n21 * n13 - n23 * n11) * detInv;
		te[8] = (n22 * n11 - n21 * n12) * detInv;
		return this;
	}
	/**
	* Transposes this matrix in place.
	*
	* @return {Matrix3} A reference to this matrix.
	*/
	transpose() {
		let tmp;
		const m = this.elements;
		tmp = m[1];
		m[1] = m[3];
		m[3] = tmp;
		tmp = m[2];
		m[2] = m[6];
		m[6] = tmp;
		tmp = m[5];
		m[5] = m[7];
		m[7] = tmp;
		return this;
	}
	/**
	* Computes the normal matrix which is the inverse transpose of the upper
	* left 3x3 portion of the given 4x4 matrix.
	*
	* @param {Matrix4} matrix4 - The 4x4 matrix.
	* @return {Matrix3} A reference to this matrix.
	*/
	getNormalMatrix(matrix4) {
		return this.setFromMatrix4(matrix4).invert().transpose();
	}
	/**
	* Transposes this matrix into the supplied array, and returns itself unchanged.
	*
	* @param {Array<number>} r - An array to store the transposed matrix elements.
	* @return {Matrix3} A reference to this matrix.
	*/
	transposeIntoArray(r) {
		const m = this.elements;
		r[0] = m[0];
		r[1] = m[3];
		r[2] = m[6];
		r[3] = m[1];
		r[4] = m[4];
		r[5] = m[7];
		r[6] = m[2];
		r[7] = m[5];
		r[8] = m[8];
		return this;
	}
	/**
	* Sets the UV transform matrix from offset, repeat, rotation, and center.
	*
	* @param {number} tx - Offset x.
	* @param {number} ty - Offset y.
	* @param {number} sx - Repeat x.
	* @param {number} sy - Repeat y.
	* @param {number} rotation - Rotation, in radians. Positive values rotate counterclockwise.
	* @param {number} cx - Center x of rotation.
	* @param {number} cy - Center y of rotation
	* @return {Matrix3} A reference to this matrix.
	*/
	setUvTransform(tx, ty, sx, sy, rotation, cx, cy) {
		const c = Math.cos(rotation);
		const s = Math.sin(rotation);
		this.set(sx * c, sx * s, -sx * (c * cx + s * cy) + cx + tx, -sy * s, sy * c, -sy * (-s * cx + c * cy) + cy + ty, 0, 0, 1);
		return this;
	}
	/**
	* Scales this matrix with the given scalar values.
	*
	* @deprecated
	* @param {number} sx - The amount to scale in the X axis.
	* @param {number} sy - The amount to scale in the Y axis.
	* @return {Matrix3} A reference to this matrix.
	*/
	scale(sx, sy) {
		warnOnce("Matrix3: .scale() is deprecated. Use .makeScale() instead.");
		this.premultiply(_m3.makeScale(sx, sy));
		return this;
	}
	/**
	* Rotates this matrix by the given angle.
	*
	* @deprecated
	* @param {number} theta - The rotation in radians.
	* @return {Matrix3} A reference to this matrix.
	*/
	rotate(theta) {
		warnOnce("Matrix3: .rotate() is deprecated. Use .makeRotation() instead.");
		this.premultiply(_m3.makeRotation(-theta));
		return this;
	}
	/**
	* Translates this matrix by the given scalar values.
	*
	* @deprecated
	* @param {number} tx - The amount to translate in the X axis.
	* @param {number} ty - The amount to translate in the Y axis.
	* @return {Matrix3} A reference to this matrix.
	*/
	translate(tx, ty) {
		warnOnce("Matrix3: .translate() is deprecated. Use .makeTranslation() instead.");
		this.premultiply(_m3.makeTranslation(tx, ty));
		return this;
	}
	/**
	* Sets this matrix as a 2D translation transform.
	*
	* @param {number|Vector2} x - The amount to translate in the X axis or alternatively a translation vector.
	* @param {number} y - The amount to translate in the Y axis.
	* @return {Matrix3} A reference to this matrix.
	*/
	makeTranslation(x, y) {
		if (x.isVector2) this.set(1, 0, x.x, 0, 1, x.y, 0, 0, 1);
		else this.set(1, 0, x, 0, 1, y, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a 2D rotational transformation.
	*
	* @param {number} theta - The rotation in radians.
	* @return {Matrix3} A reference to this matrix.
	*/
	makeRotation(theta) {
		const c = Math.cos(theta);
		const s = Math.sin(theta);
		this.set(c, -s, 0, s, c, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a 2D scale transform.
	*
	* @param {number} x - The amount to scale in the X axis.
	* @param {number} y - The amount to scale in the Y axis.
	* @return {Matrix3} A reference to this matrix.
	*/
	makeScale(x, y) {
		this.set(x, 0, 0, 0, y, 0, 0, 0, 1);
		return this;
	}
	/**
	* Returns `true` if this matrix is equal with the given one.
	*
	* @param {Matrix3} matrix - The matrix to test for equality.
	* @return {boolean} Whether this matrix is equal with the given one.
	*/
	equals(matrix) {
		const te = this.elements;
		const me = matrix.elements;
		for (let i = 0; i < 9; i++) if (te[i] !== me[i]) return false;
		return true;
	}
	/**
	* Sets the elements of the matrix from the given array.
	*
	* @param {Array<number>} array - The matrix elements in column-major order.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Matrix3} A reference to this matrix.
	*/
	fromArray(array, offset = 0) {
		for (let i = 0; i < 9; i++) this.elements[i] = array[i + offset];
		return this;
	}
	/**
	* Writes the elements of this matrix to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number>} [array=[]] - The target array holding the matrix elements in column-major order.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number>} The matrix elements in column-major order.
	*/
	toArray(array = [], offset = 0) {
		const te = this.elements;
		array[offset] = te[0];
		array[offset + 1] = te[1];
		array[offset + 2] = te[2];
		array[offset + 3] = te[3];
		array[offset + 4] = te[4];
		array[offset + 5] = te[5];
		array[offset + 6] = te[6];
		array[offset + 7] = te[7];
		array[offset + 8] = te[8];
		return array;
	}
	/**
	* Returns a matrix with copied values from this instance.
	*
	* @return {Matrix3} A clone of this instance.
	*/
	clone() {
		return new this.constructor().fromArray(this.elements);
	}
};
const _m3 = /*@__PURE__*/ new Matrix3();
const LINEAR_REC709_TO_XYZ = /*@__PURE__*/ new Matrix3().set(.4123908, .3575843, .1804808, .212639, .7151687, .0721923, .0193308, .1191948, .9505322);
const XYZ_TO_LINEAR_REC709 = /*@__PURE__*/ new Matrix3().set(3.2409699, -1.5373832, -.4986108, -.9692436, 1.8759675, .0415551, .0556301, -.203977, 1.0569715);
function createColorManagement() {
	const ColorManagement = {
		enabled: true,
		workingColorSpace: LinearSRGBColorSpace,
		/**
		* Implementations of supported color spaces.
		*
		* Required:
		*	- primaries: chromaticity coordinates [ rx ry gx gy bx by ]
		*	- whitePoint: reference white [ x y ]
		*	- transfer: transfer function (pre-defined)
		*	- toXYZ: Matrix3 RGB to XYZ transform
		*	- fromXYZ: Matrix3 XYZ to RGB transform
		*	- luminanceCoefficients: RGB luminance coefficients
		*
		* Optional:
		*  - outputColorSpaceConfig: { drawingBufferColorSpace: ColorSpace, toneMappingMode: 'extended' | 'standard' }
		*  - workingColorSpaceConfig: { unpackColorSpace: ColorSpace }
		*
		* Reference:
		* - https://www.russellcottrell.com/photo/matrixCalculator.htm
		*/
		spaces: {},
		convert: function(color, sourceColorSpace, targetColorSpace) {
			if (this.enabled === false || sourceColorSpace === targetColorSpace || !sourceColorSpace || !targetColorSpace) return color;
			if (this.spaces[sourceColorSpace].transfer === "srgb") {
				color.r = SRGBToLinear(color.r);
				color.g = SRGBToLinear(color.g);
				color.b = SRGBToLinear(color.b);
			}
			if (this.spaces[sourceColorSpace].primaries !== this.spaces[targetColorSpace].primaries) {
				color.applyMatrix3(this.spaces[sourceColorSpace].toXYZ);
				color.applyMatrix3(this.spaces[targetColorSpace].fromXYZ);
			}
			if (this.spaces[targetColorSpace].transfer === "srgb") {
				color.r = LinearToSRGB(color.r);
				color.g = LinearToSRGB(color.g);
				color.b = LinearToSRGB(color.b);
			}
			return color;
		},
		workingToColorSpace: function(color, targetColorSpace) {
			return this.convert(color, this.workingColorSpace, targetColorSpace);
		},
		colorSpaceToWorking: function(color, sourceColorSpace) {
			return this.convert(color, sourceColorSpace, this.workingColorSpace);
		},
		getPrimaries: function(colorSpace) {
			return this.spaces[colorSpace].primaries;
		},
		getTransfer: function(colorSpace) {
			if (colorSpace === "") return LinearTransfer;
			return this.spaces[colorSpace].transfer;
		},
		getToneMappingMode: function(colorSpace) {
			return this.spaces[colorSpace].outputColorSpaceConfig.toneMappingMode || "standard";
		},
		getLuminanceCoefficients: function(target, colorSpace = this.workingColorSpace) {
			return target.fromArray(this.spaces[colorSpace].luminanceCoefficients);
		},
		define: function(colorSpaces) {
			Object.assign(this.spaces, colorSpaces);
		},
		_getMatrix: function(targetMatrix, sourceColorSpace, targetColorSpace) {
			return targetMatrix.copy(this.spaces[targetColorSpace].fromXYZ).multiply(this.spaces[sourceColorSpace].toXYZ);
		},
		_getDrawingBufferColorSpace: function(colorSpace) {
			return this.spaces[colorSpace].outputColorSpaceConfig.drawingBufferColorSpace;
		},
		_getUnpackColorSpace: function(colorSpace = this.workingColorSpace) {
			return this.spaces[colorSpace].workingColorSpaceConfig.unpackColorSpace;
		}
	};
	/******************************************************************************
	* sRGB definitions
	*/
	const REC709_PRIMARIES = [
		.64,
		.33,
		.3,
		.6,
		.15,
		.06
	];
	const REC709_LUMINANCE_COEFFICIENTS = [
		.2126,
		.7152,
		.0722
	];
	const D65 = [.3127, .329];
	ColorManagement.define({
		[LinearSRGBColorSpace]: {
			primaries: REC709_PRIMARIES,
			whitePoint: D65,
			transfer: LinearTransfer,
			toXYZ: LINEAR_REC709_TO_XYZ,
			fromXYZ: XYZ_TO_LINEAR_REC709,
			luminanceCoefficients: REC709_LUMINANCE_COEFFICIENTS,
			workingColorSpaceConfig: { unpackColorSpace: SRGBColorSpace },
			outputColorSpaceConfig: { drawingBufferColorSpace: SRGBColorSpace }
		},
		[SRGBColorSpace]: {
			primaries: REC709_PRIMARIES,
			whitePoint: D65,
			transfer: SRGBTransfer,
			toXYZ: LINEAR_REC709_TO_XYZ,
			fromXYZ: XYZ_TO_LINEAR_REC709,
			luminanceCoefficients: REC709_LUMINANCE_COEFFICIENTS,
			outputColorSpaceConfig: { drawingBufferColorSpace: SRGBColorSpace }
		}
	});
	return ColorManagement;
}
const ColorManagement = /*@__PURE__*/ createColorManagement();
function SRGBToLinear(c) {
	return c < .04045 ? c * .0773993808 : Math.pow(c * .9478672986 + .0521327014, 2.4);
}
function LinearToSRGB(c) {
	return c < .0031308 ? c * 12.92 : 1.055 * Math.pow(c, .41666) - .055;
}
let _canvas;
/**
* A class containing utility functions for images.
*
* @hideconstructor
*/
var ImageUtils = class {
	/**
	* Returns a data URI containing a representation of the given image.
	*
	* @param {(HTMLImageElement|HTMLCanvasElement)} image - The image object.
	* @param {string} [type='image/png'] - Indicates the image format.
	* @return {string} The data URI.
	*/
	static getDataURL(image, type = "image/png") {
		if (/^data:/i.test(image.src)) return image.src;
		if (typeof HTMLCanvasElement === "undefined") return image.src;
		let canvas;
		if (image instanceof HTMLCanvasElement) canvas = image;
		else {
			if (_canvas === void 0) _canvas = createElementNS("canvas");
			_canvas.width = image.width;
			_canvas.height = image.height;
			const context = _canvas.getContext("2d");
			if (image instanceof ImageData) context.putImageData(image, 0, 0);
			else context.drawImage(image, 0, 0, image.width, image.height);
			canvas = _canvas;
		}
		return canvas.toDataURL(type);
	}
	/**
	* Converts the given sRGB image data to linear color space.
	*
	* @param {(HTMLImageElement|HTMLCanvasElement|ImageBitmap|Object)} image - The image object.
	* @return {HTMLCanvasElement|Object} The converted image.
	*/
	static sRGBToLinear(image) {
		if (typeof HTMLImageElement !== "undefined" && image instanceof HTMLImageElement || typeof HTMLCanvasElement !== "undefined" && image instanceof HTMLCanvasElement || typeof ImageBitmap !== "undefined" && image instanceof ImageBitmap) {
			const canvas = createElementNS("canvas");
			canvas.width = image.width;
			canvas.height = image.height;
			const context = canvas.getContext("2d");
			context.drawImage(image, 0, 0, image.width, image.height);
			const imageData = context.getImageData(0, 0, image.width, image.height);
			const data = imageData.data;
			for (let i = 0; i < data.length; i++) data[i] = SRGBToLinear(data[i] / 255) * 255;
			context.putImageData(imageData, 0, 0);
			return canvas;
		} else if (image.data) {
			const data = image.data.slice(0);
			for (let i = 0; i < data.length; i++) if (data instanceof Uint8Array || data instanceof Uint8ClampedArray) data[i] = Math.floor(SRGBToLinear(data[i] / 255) * 255);
			else data[i] = SRGBToLinear(data[i]);
			return {
				data,
				width: image.width,
				height: image.height
			};
		} else {
			warn("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.");
			return image;
		}
	}
};
let _sourceId = 0;
/**
* Represents the data source of a texture.
*
* The main purpose of this class is to decouple the data definition from the texture
* definition so the same data can be used with multiple texture instances.
*/
var TextureSource = class {
	/**
	* Constructs a new texture source.
	*
	* @param {any} [data=null] - The data definition of a texture.
	*/
	constructor(data = null) {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isTextureSource = true;
		/**
		* The ID of the source.
		*
		* @name TextureSource#id
		* @type {number}
		* @readonly
		*/
		Object.defineProperty(this, "id", { value: _sourceId++ });
		/**
		* The UUID of the source.
		*
		* @type {string}
		* @readonly
		*/
		this.uuid = generateUUID();
		/**
		* The data definition of a texture.
		*
		* @type {any}
		*/
		this.data = data;
		/**
		* This property is only relevant when {@link TextureSource#needsUpdate} is set to `true` and
		* provides more control on how texture data should be processed. When `dataReady` is set
		* to `false`, the engine performs the memory allocation (if necessary) but does not transfer
		* the data into the GPU memory.
		*
		* @type {boolean}
		* @default true
		*/
		this.dataReady = true;
		/**
		* This starts at `0` and counts how many times {@link TextureSource#needsUpdate} is set to `true`.
		*
		* @type {number}
		* @readonly
		* @default 0
		*/
		this.version = 0;
	}
	/**
	* Returns the dimensions of the source into the given target vector.
	*
	* @param {(Vector2|Vector3)} target - The target object the result is written into.
	* @return {(Vector2|Vector3)} The dimensions of the source.
	*/
	getSize(target) {
		const data = this.data;
		if (typeof HTMLVideoElement !== "undefined" && data instanceof HTMLVideoElement) target.set(data.videoWidth, data.videoHeight, 0);
		else if (typeof VideoFrame !== "undefined" && data instanceof VideoFrame) target.set(data.displayWidth, data.displayHeight, 0);
		else if (data !== null) target.set(data.width || 0, data.height || 0, data.depth || 0);
		else target.set(0, 0, 0);
		return target;
	}
	/**
	* When the property is set to `true`, the engine allocates the memory
	* for the texture (if necessary) and triggers the actual texture upload
	* to the GPU next time the source is used.
	*
	* @type {boolean}
	* @default false
	* @param {boolean} value
	*/
	set needsUpdate(value) {
		if (value === true) this.version++;
	}
	/**
	* Serializes the source into JSON.
	*
	* @param {?(Object|string)} meta - An optional value holding meta information about the serialization.
	* @return {Object} A JSON object representing the serialized source.
	* @see {@link ObjectLoader#parse}
	*/
	toJSON(meta) {
		const isRootObject = meta === void 0 || typeof meta === "string";
		if (!isRootObject && meta.images[this.uuid] !== void 0) return meta.images[this.uuid];
		const output = {
			uuid: this.uuid,
			url: ""
		};
		const data = this.data;
		if (data !== null) {
			let url;
			if (Array.isArray(data)) {
				url = [];
				for (let i = 0, l = data.length; i < l; i++) if (data[i].isDataTexture) url.push(serializeImage(data[i].image));
				else url.push(serializeImage(data[i]));
			} else url = serializeImage(data);
			output.url = url;
		}
		if (!isRootObject) meta.images[this.uuid] = output;
		return output;
	}
};
function serializeImage(image) {
	if (typeof HTMLImageElement !== "undefined" && image instanceof HTMLImageElement || typeof HTMLCanvasElement !== "undefined" && image instanceof HTMLCanvasElement || typeof ImageBitmap !== "undefined" && image instanceof ImageBitmap) return ImageUtils.getDataURL(image);
	else if (image.data) return {
		data: Array.from(image.data),
		width: image.width,
		height: image.height,
		type: image.data.constructor.name
	};
	else {
		warn("Texture: Unable to serialize Texture.");
		return {};
	}
}
let _textureId = 0;
const _tempVec3 = /*@__PURE__*/ new Vector3();
/**
* Base class for all textures.
*
* Note: After the initial use of a texture, its dimensions, format, and type
* cannot be changed. Instead, call {@link Texture#dispose} on the texture and instantiate a new one.
*
* @augments EventDispatcher
*/
var Texture = class Texture extends EventDispatcher {
	/**
	* Constructs a new texture.
	*
	* @param {?Object} [image=Texture.DEFAULT_IMAGE] - The image holding the texture data.
	* @param {number} [mapping=Texture.DEFAULT_MAPPING] - The texture mapping.
	* @param {number} [wrapS=ClampToEdgeWrapping] - The wrapS value.
	* @param {number} [wrapT=ClampToEdgeWrapping] - The wrapT value.
	* @param {number} [magFilter=LinearFilter] - The mag filter value.
	* @param {number} [minFilter=LinearMipmapLinearFilter] - The min filter value.
	* @param {number} [format=RGBAFormat] - The texture format.
	* @param {number} [type=UnsignedByteType] - The texture type.
	* @param {number} [anisotropy=Texture.DEFAULT_ANISOTROPY] - The anisotropy value.
	* @param {string} [colorSpace=NoColorSpace] - The color space.
	*/
	constructor(image = Texture.DEFAULT_IMAGE, mapping = Texture.DEFAULT_MAPPING, wrapS = ClampToEdgeWrapping, wrapT = ClampToEdgeWrapping, magFilter = LinearFilter, minFilter = LinearMipmapLinearFilter, format = RGBAFormat, type = UnsignedByteType, anisotropy = Texture.DEFAULT_ANISOTROPY, colorSpace = "") {
		super();
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isTexture = true;
		/**
		* The ID of the texture.
		*
		* @name Texture#id
		* @type {number}
		* @readonly
		*/
		Object.defineProperty(this, "id", { value: _textureId++ });
		/**
		* The UUID of the texture.
		*
		* @type {string}
		* @readonly
		*/
		this.uuid = generateUUID();
		/**
		* The name of the texture.
		*
		* @type {string}
		*/
		this.name = "";
		/**
		* The data definition of a texture. A reference to the data source can be
		* shared across textures. This is often useful in context of spritesheets
		* where multiple textures render the same data but with different texture
		* transformations.
		*
		* @type {TextureSource}
		*/
		this.source = new TextureSource(image);
		/**
		* An array holding user-defined mipmaps.
		*
		* @type {Array<Object>}
		*/
		this.mipmaps = [];
		/**
		* How the texture is applied to the object. The value `UVMapping`
		* is the default, where texture or uv coordinates are used to apply the map.
		*
		* @type {(UVMapping|CubeReflectionMapping|CubeRefractionMapping|EquirectangularReflectionMapping|EquirectangularRefractionMapping)}
		* @default UVMapping
		*/
		this.mapping = mapping;
		/**
		* Lets you select the uv attribute to map the texture to. `0` for `uv`,
		* `1` for `uv1`, `2` for `uv2` and `3` for `uv3`.
		*
		* @type {number}
		* @default 0
		*/
		this.channel = 0;
		/**
		* This defines how the texture is wrapped horizontally and corresponds to
		* *U* in UV mapping.
		*
		* @type {(RepeatWrapping|ClampToEdgeWrapping|MirroredRepeatWrapping)}
		* @default ClampToEdgeWrapping
		*/
		this.wrapS = wrapS;
		/**
		* This defines how the texture is wrapped horizontally and corresponds to
		* *V* in UV mapping.
		*
		* @type {(RepeatWrapping|ClampToEdgeWrapping|MirroredRepeatWrapping)}
		* @default ClampToEdgeWrapping
		*/
		this.wrapT = wrapT;
		/**
		* How the texture is sampled when a texel covers more than one pixel.
		*
		* @type {(NearestFilter|NearestMipmapNearestFilter|NearestMipmapLinearFilter|LinearFilter|LinearMipmapNearestFilter|LinearMipmapLinearFilter)}
		* @default LinearFilter
		*/
		this.magFilter = magFilter;
		/**
		* How the texture is sampled when a texel covers less than one pixel.
		*
		* @type {(NearestFilter|NearestMipmapNearestFilter|NearestMipmapLinearFilter|LinearFilter|LinearMipmapNearestFilter|LinearMipmapLinearFilter)}
		* @default LinearMipmapLinearFilter
		*/
		this.minFilter = minFilter;
		/**
		* The number of samples taken along the axis through the pixel that has the
		* highest density of texels. By default, this value is `1`. A higher value
		* gives a less blurry result than a basic mipmap, at the cost of more
		* texture samples being used.
		*
		* @type {number}
		* @default Texture.DEFAULT_ANISOTROPY
		*/
		this.anisotropy = anisotropy;
		/**
		* The format of the texture.
		*
		* @type {number}
		* @default RGBAFormat
		*/
		this.format = format;
		/**
		* The default internal format is derived from {@link Texture#format} and {@link Texture#type} and
		* defines how the texture data is going to be stored on the GPU.
		*
		* This property allows to overwrite the default format.
		*
		* @type {?string}
		* @default null
		*/
		this.internalFormat = null;
		/**
		* The data type of the texture.
		*
		* @type {number}
		* @default UnsignedByteType
		*/
		this.type = type;
		/**
		* How much a single repetition of the texture is offset from the beginning,
		* in each direction U and V. Typical range is `0.0` to `1.0`.
		*
		* @type {Vector2}
		* @default (0,0)
		*/
		this.offset = new Vector2(0, 0);
		/**
		* How many times the texture is repeated across the surface, in each
		* direction U and V. If repeat is set greater than `1` in either direction,
		* the corresponding wrap parameter should also be set to `RepeatWrapping`
		* or `MirroredRepeatWrapping` to achieve the desired tiling effect.
		*
		* @type {Vector2}
		* @default (1,1)
		*/
		this.repeat = new Vector2(1, 1);
		/**
		* The point around which rotation occurs. A value of `(0.5, 0.5)` corresponds
		* to the center of the texture. Default is `(0, 0)`, the lower left.
		*
		* @type {Vector2}
		* @default (0,0)
		*/
		this.center = new Vector2(0, 0);
		/**
		* How much the texture is rotated around the center point, in radians.
		* Positive values are counter-clockwise.
		*
		* @type {number}
		* @default 0
		*/
		this.rotation = 0;
		/**
		* Whether to update the texture's uv-transformation {@link Texture#matrix}
		* from the properties {@link Texture#offset}, {@link Texture#repeat},
		* {@link Texture#rotation}, and {@link Texture#center}.
		*
		* Set this to `false` if you are specifying the uv-transform matrix directly.
		*
		* @type {boolean}
		* @default true
		*/
		this.matrixAutoUpdate = true;
		/**
		* The uv-transformation matrix of the texture.
		*
		* @type {Matrix3}
		*/
		this.matrix = new Matrix3();
		/**
		* Whether to generate mipmaps (if possible) for a texture.
		*
		* Set this to `false` if you are creating mipmaps manually.
		*
		* @type {boolean}
		* @default true
		*/
		this.generateMipmaps = true;
		/**
		* Whether the renderer regenerates the mipmaps automatically whenever the
		* texture is uploaded, rendered to or copied into. Set this to `false` to
		* pause the regeneration and write the mip levels yourself. Requires
		* {@link Texture#generateMipmaps}.
		*
		* @type {boolean}
		* @default true
		*/
		this.mipmapsAutoUpdate = true;
		/**
		* If set to `true`, the alpha channel, if present, is multiplied into the
		* color channels when the texture is uploaded to the GPU.
		*
		* Note that this property has no effect when using `ImageBitmap`. You need to
		* configure premultiply alpha on bitmap creation instead.
		*
		* @type {boolean}
		* @default false
		*/
		this.premultiplyAlpha = false;
		/**
		* If set to `true`, the texture is flipped along the vertical axis when
		* uploaded to the GPU.
		*
		* Note that this property has no effect when using `ImageBitmap`. You need to
		* configure the flip on bitmap creation instead.
		*
		* @type {boolean}
		* @default true
		*/
		this.flipY = true;
		/**
		* Specifies the alignment requirements for the start of each pixel row in memory.
		* The allowable values are `1` (byte-alignment), `2` (rows aligned to even-numbered bytes),
		* `4` (word-alignment), and `8` (rows start on double-word boundaries).
		*
		* @type {number}
		* @default 4
		*/
		this.unpackAlignment = 4;
		/**
		* Textures containing color data should be annotated with `SRGBColorSpace` or `LinearSRGBColorSpace`.
		*
		* @type {string}
		* @default NoColorSpace
		*/
		this.colorSpace = colorSpace;
		/**
		* An object that can be used to store custom data about the texture. It
		* should not hold references to functions as these will not be cloned.
		*
		* @type {Object}
		*/
		this.userData = {};
		/**
		* This can be used to only update a subregion or specific rows of the texture (for example, just the
		* first 3 rows). Use the `addUpdateRange()` function to add ranges to this array.
		*
		* @type {Array<Object>}
		*/
		this.updateRanges = [];
		/**
		* This starts at `0` and counts how many times {@link Texture#needsUpdate} is set to `true`.
		*
		* @type {number}
		* @readonly
		* @default 0
		*/
		this.version = 0;
		/**
		* A callback function, called when the texture is updated (e.g., when
		* {@link Texture#needsUpdate} has been set to true and then the texture is used).
		*
		* @type {?Function}
		* @default null
		*/
		this.onUpdate = null;
		/**
		* An optional back reference to the textures render target.
		*
		* @type {?(RenderTarget|WebGLRenderTarget)}
		* @default null
		*/
		this.renderTarget = null;
		/**
		* Indicates whether a texture belongs to a render target or not.
		*
		* @type {boolean}
		* @readonly
		* @default false
		*/
		this.isRenderTargetTexture = false;
		/**
		* Indicates if a texture should be handled like a texture array.
		*
		* @type {boolean}
		* @readonly
		* @default false
		*/
		this.isArrayTexture = image && image.depth && image.depth > 1 ? true : false;
		/**
		* Indicates whether this texture should be processed by `PMREMGenerator` or not
		* (only relevant for render target textures).
		*
		* @type {number}
		* @readonly
		* @default 0
		*/
		this.pmremVersion = 0;
		/**
		* Indicates whether this texture is a prefiltered cube environment map generated
		* by {@link PMREMGenerator}.
		*
		* @type {boolean}
		* @readonly
		* @default false
		*/
		this.isPMREMTexture = false;
		/**
		* Whether the texture should use one of the 16 bit integer formats which are normalized
		* to [0, 1] or [-1, 1] (depending on signed/unsigned) when sampled.
		*
		* @type {boolean}
		* @default false
		*/
		this.normalized = false;
	}
	/**
	* The width of the texture in pixels.
	*/
	get width() {
		return this.source.getSize(_tempVec3).x;
	}
	/**
	* The height of the texture in pixels.
	*/
	get height() {
		return this.source.getSize(_tempVec3).y;
	}
	/**
	* The depth of the texture in pixels.
	*/
	get depth() {
		return this.source.getSize(_tempVec3).z;
	}
	/**
	* The image object holding the texture data.
	*
	* @type {?Object}
	*/
	get image() {
		return this.source.data;
	}
	set image(value) {
		this.source.data = value;
	}
	/**
	* Updates the texture transformation matrix from the properties {@link Texture#offset},
	* {@link Texture#repeat}, {@link Texture#rotation}, and {@link Texture#center}.
	*/
	updateMatrix() {
		this.matrix.setUvTransform(this.offset.x, this.offset.y, this.repeat.x, this.repeat.y, this.rotation, this.center.x, this.center.y);
	}
	/**
	* Adds a range of data in the data texture to be updated on the GPU.
	*
	* @param {number} start - Position at which to start update.
	* @param {number} count - The number of components to update.
	*/
	addUpdateRange(start, count) {
		this.updateRanges.push({
			start,
			count
		});
	}
	/**
	* Clears the update ranges.
	*/
	clearUpdateRanges() {
		this.updateRanges.length = 0;
	}
	/**
	* Returns a new texture with copied values from this instance.
	*
	* @return {Texture} A clone of this instance.
	*/
	clone() {
		return new this.constructor().copy(this);
	}
	/**
	* Copies the values of the given texture to this instance.
	*
	* @param {Texture} source - The texture to copy.
	* @return {Texture} A reference to this instance.
	*/
	copy(source) {
		this.name = source.name;
		this.source = source.source;
		this.mipmaps = source.mipmaps.slice(0);
		this.mapping = source.mapping;
		this.channel = source.channel;
		this.wrapS = source.wrapS;
		this.wrapT = source.wrapT;
		this.magFilter = source.magFilter;
		this.minFilter = source.minFilter;
		this.anisotropy = source.anisotropy;
		this.format = source.format;
		this.internalFormat = source.internalFormat;
		this.type = source.type;
		this.normalized = source.normalized;
		this.offset.copy(source.offset);
		this.repeat.copy(source.repeat);
		this.center.copy(source.center);
		this.rotation = source.rotation;
		this.matrixAutoUpdate = source.matrixAutoUpdate;
		this.matrix.copy(source.matrix);
		this.generateMipmaps = source.generateMipmaps;
		this.mipmapsAutoUpdate = source.mipmapsAutoUpdate;
		this.premultiplyAlpha = source.premultiplyAlpha;
		this.flipY = source.flipY;
		this.unpackAlignment = source.unpackAlignment;
		this.colorSpace = source.colorSpace;
		this.renderTarget = source.renderTarget;
		this.isRenderTargetTexture = source.isRenderTargetTexture;
		this.isPMREMTexture = source.isPMREMTexture;
		this.isArrayTexture = source.isArrayTexture;
		this.userData = JSON.parse(JSON.stringify(source.userData));
		this.needsUpdate = true;
		return this;
	}
	/**
	* Sets this texture's properties based on `values`.
	* @param {Object} values - A container with texture parameters.
	*/
	setValues(values) {
		for (const key in values) {
			const newValue = values[key];
			if (newValue === void 0) {
				warn(`Texture.setValues(): parameter '${key}' has value of undefined.`);
				continue;
			}
			const currentValue = this[key];
			if (currentValue === void 0) {
				warn(`Texture.setValues(): property '${key}' does not exist.`);
				continue;
			}
			if (currentValue && newValue && currentValue.isVector2 && newValue.isVector2) currentValue.copy(newValue);
			else if (currentValue && newValue && currentValue.isVector3 && newValue.isVector3) currentValue.copy(newValue);
			else if (currentValue && newValue && currentValue.isMatrix3 && newValue.isMatrix3) currentValue.copy(newValue);
			else this[key] = newValue;
		}
	}
	/**
	* Serializes the texture into JSON.
	*
	* @param {?(Object|string)} meta - An optional value holding meta information about the serialization.
	* @return {Object} A JSON object representing the serialized texture.
	* @see {@link ObjectLoader#parse}
	*/
	toJSON(meta) {
		const isRootObject = meta === void 0 || typeof meta === "string";
		if (!isRootObject && meta.textures[this.uuid] !== void 0) return meta.textures[this.uuid];
		const output = {
			metadata: {
				version: 4.7,
				type: "Texture",
				generator: "Texture.toJSON"
			},
			uuid: this.uuid,
			name: this.name,
			image: this.source.toJSON(meta).uuid,
			mapping: this.mapping,
			channel: this.channel,
			repeat: [this.repeat.x, this.repeat.y],
			offset: [this.offset.x, this.offset.y],
			center: [this.center.x, this.center.y],
			rotation: this.rotation,
			wrap: [this.wrapS, this.wrapT],
			format: this.format,
			internalFormat: this.internalFormat,
			type: this.type,
			normalized: this.normalized,
			colorSpace: this.colorSpace,
			minFilter: this.minFilter,
			magFilter: this.magFilter,
			anisotropy: this.anisotropy,
			flipY: this.flipY,
			generateMipmaps: this.generateMipmaps,
			mipmapsAutoUpdate: this.mipmapsAutoUpdate,
			premultiplyAlpha: this.premultiplyAlpha,
			unpackAlignment: this.unpackAlignment
		};
		if (Object.keys(this.userData).length > 0) output.userData = this.userData;
		if (!isRootObject) meta.textures[this.uuid] = output;
		return output;
	}
	/**
	* Frees the GPU-related resources allocated by this instance. Call this
	* method whenever this instance is no longer used in your app.
	*
	* Textures that belong to a render target are managed by the render target.
	* Calling this method on such a texture only dispatches the dispose event but
	* does not free any GPU resources. Use {@link RenderTarget#dispose} instead.
	*
	* @fires Texture#dispose
	*/
	dispose() {
		/**
		* Fires when the texture has been disposed of.
		*
		* @event Texture#dispose
		* @type {Object}
		*/
		this.dispatchEvent({ type: "dispose" });
	}
	/**
	* Transforms the given uv vector with the textures uv transformation matrix.
	*
	* @param {Vector2} uv - The uv vector.
	* @return {Vector2} The transformed uv vector.
	*/
	transformUv(uv) {
		if (this.mapping !== 300) return uv;
		uv.applyMatrix3(this.matrix);
		if (uv.x < 0 || uv.x > 1) switch (this.wrapS) {
			case RepeatWrapping:
				uv.x = uv.x - Math.floor(uv.x);
				break;
			case ClampToEdgeWrapping:
				uv.x = uv.x < 0 ? 0 : 1;
				break;
			case MirroredRepeatWrapping: if (Math.abs(Math.floor(uv.x) % 2) === 1) uv.x = Math.ceil(uv.x) - uv.x;
			else uv.x = uv.x - Math.floor(uv.x);
		}
		if (uv.y < 0 || uv.y > 1) switch (this.wrapT) {
			case RepeatWrapping:
				uv.y = uv.y - Math.floor(uv.y);
				break;
			case ClampToEdgeWrapping:
				uv.y = uv.y < 0 ? 0 : 1;
				break;
			case MirroredRepeatWrapping: if (Math.abs(Math.floor(uv.y) % 2) === 1) uv.y = Math.ceil(uv.y) - uv.y;
			else uv.y = uv.y - Math.floor(uv.y);
		}
		if (this.flipY) uv.y = 1 - uv.y;
		return uv;
	}
	/**
	* Setting this property to `true` indicates the engine the texture
	* must be updated in the next render. This triggers a texture upload
	* to the GPU and ensures correct texture parameter configuration.
	*
	* @type {boolean}
	* @default false
	* @param {boolean} value
	*/
	set needsUpdate(value) {
		if (value === true) {
			this.version++;
			this.source.needsUpdate = true;
		}
	}
	/**
	* Setting this property to `true` indicates the engine the PMREM
	* must be regenerated.
	*
	* @type {boolean}
	* @default false
	* @param {boolean} value
	*/
	set needsPMREMUpdate(value) {
		if (value === true) this.pmremVersion++;
	}
};
/**
* The default image for all textures.
*
* @static
* @type {?Image}
* @default null
*/
Texture.DEFAULT_IMAGE = null;
/**
* The default mapping for all textures.
*
* @static
* @type {number}
* @default UVMapping
*/
Texture.DEFAULT_MAPPING = 300;
/**
* The default anisotropy value for all textures.
*
* @static
* @type {number}
* @default 1
*/
Texture.DEFAULT_ANISOTROPY = 1;
/**
* Class representing a 4D vector. A 4D vector is an ordered quadruplet of numbers
* (labeled x, y, z and w), which can be used to represent a number of things, such as:
*
* - A point in 4D space.
* - A direction and length in 4D space. In three.js the length will
* always be the Euclidean distance(straight-line distance) from `(0, 0, 0, 0)` to `(x, y, z, w)`
* and the direction is also measured from `(0, 0, 0, 0)` towards `(x, y, z, w)`.
* - Any arbitrary ordered quadruplet of numbers.
*
* There are other things a 4D vector can be used to represent, however these
* are the most common uses in *three.js*.
*
* Iterating through a vector instance will yield its components `(x, y, z, w)` in
* the corresponding order.
* ```js
* const a = new THREE.Vector4( 0, 1, 0, 0 );
*
* //no arguments; will be initialised to (0, 0, 0, 1)
* const b = new THREE.Vector4( );
*
* const d = a.dot( b );
* ```
*/
var Vector4 = class {
	static {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.prototype.isVector4 = true;
	}
	/**
	* Constructs a new 4D vector.
	*
	* @param {number} [x=0] - The x value of this vector.
	* @param {number} [y=0] - The y value of this vector.
	* @param {number} [z=0] - The z value of this vector.
	* @param {number} [w=1] - The w value of this vector.
	*/
	constructor(x = 0, y = 0, z = 0, w = 1) {
		/**
		* The x value of this vector.
		*
		* @type {number}
		*/
		this.x = x;
		/**
		* The y value of this vector.
		*
		* @type {number}
		*/
		this.y = y;
		/**
		* The z value of this vector.
		*
		* @type {number}
		*/
		this.z = z;
		/**
		* The w value of this vector.
		*
		* @type {number}
		*/
		this.w = w;
	}
	/**
	* Alias for {@link Vector4#z}.
	*
	* @type {number}
	*/
	get width() {
		return this.z;
	}
	set width(value) {
		this.z = value;
	}
	/**
	* Alias for {@link Vector4#w}.
	*
	* @type {number}
	*/
	get height() {
		return this.w;
	}
	set height(value) {
		this.w = value;
	}
	/**
	* Sets the vector components.
	*
	* @param {number} x - The value of the x component.
	* @param {number} y - The value of the y component.
	* @param {number} z - The value of the z component.
	* @param {number} w - The value of the w component.
	* @return {Vector4} A reference to this vector.
	*/
	set(x, y, z, w) {
		this.x = x;
		this.y = y;
		this.z = z;
		this.w = w;
		return this;
	}
	/**
	* Sets the vector components to the same value.
	*
	* @param {number} scalar - The value to set for all vector components.
	* @return {Vector4} A reference to this vector.
	*/
	setScalar(scalar) {
		this.x = scalar;
		this.y = scalar;
		this.z = scalar;
		this.w = scalar;
		return this;
	}
	/**
	* Sets the vector's x component to the given value
	*
	* @param {number} x - The value to set.
	* @return {Vector4} A reference to this vector.
	*/
	setX(x) {
		this.x = x;
		return this;
	}
	/**
	* Sets the vector's y component to the given value
	*
	* @param {number} y - The value to set.
	* @return {Vector4} A reference to this vector.
	*/
	setY(y) {
		this.y = y;
		return this;
	}
	/**
	* Sets the vector's z component to the given value
	*
	* @param {number} z - The value to set.
	* @return {Vector4} A reference to this vector.
	*/
	setZ(z) {
		this.z = z;
		return this;
	}
	/**
	* Sets the vector's w component to the given value
	*
	* @param {number} w - The value to set.
	* @return {Vector4} A reference to this vector.
	*/
	setW(w) {
		this.w = w;
		return this;
	}
	/**
	* Allows to set a vector component with an index.
	*
	* @param {number} index - The component index. `0` equals to x, `1` equals to y,
	* `2` equals to z, `3` equals to w.
	* @param {number} value - The value to set.
	* @return {Vector4} A reference to this vector.
	*/
	setComponent(index, value) {
		switch (index) {
			case 0:
				this.x = value;
				break;
			case 1:
				this.y = value;
				break;
			case 2:
				this.z = value;
				break;
			case 3:
				this.w = value;
				break;
			default: throw new Error("THREE.Vector4: index is out of range: " + index);
		}
		return this;
	}
	/**
	* Returns the value of the vector component which matches the given index.
	*
	* @param {number} index - The component index. `0` equals to x, `1` equals to y,
	* `2` equals to z, `3` equals to w.
	* @return {number} A vector component value.
	*/
	getComponent(index) {
		switch (index) {
			case 0: return this.x;
			case 1: return this.y;
			case 2: return this.z;
			case 3: return this.w;
			default: throw new Error("THREE.Vector4: index is out of range: " + index);
		}
	}
	/**
	* Returns a new vector with copied values from this instance.
	*
	* @return {Vector4} A clone of this instance.
	*/
	clone() {
		return new this.constructor(this.x, this.y, this.z, this.w);
	}
	/**
	* Copies the values of the given vector to this instance.
	*
	* @param {Vector3|Vector4} v - The vector to copy.
	* @return {Vector4} A reference to this vector.
	*/
	copy(v) {
		this.x = v.x;
		this.y = v.y;
		this.z = v.z;
		this.w = v.w !== void 0 ? v.w : 1;
		return this;
	}
	/**
	* Adds the given vector to this instance.
	*
	* @param {Vector4} v - The vector to add.
	* @return {Vector4} A reference to this vector.
	*/
	add(v) {
		this.x += v.x;
		this.y += v.y;
		this.z += v.z;
		this.w += v.w;
		return this;
	}
	/**
	* Adds the given scalar value to all components of this instance.
	*
	* @param {number} s - The scalar to add.
	* @return {Vector4} A reference to this vector.
	*/
	addScalar(s) {
		this.x += s;
		this.y += s;
		this.z += s;
		this.w += s;
		return this;
	}
	/**
	* Adds the given vectors and stores the result in this instance.
	*
	* @param {Vector4} a - The first vector.
	* @param {Vector4} b - The second vector.
	* @return {Vector4} A reference to this vector.
	*/
	addVectors(a, b) {
		this.x = a.x + b.x;
		this.y = a.y + b.y;
		this.z = a.z + b.z;
		this.w = a.w + b.w;
		return this;
	}
	/**
	* Adds the given vector scaled by the given factor to this instance.
	*
	* @param {Vector4} v - The vector.
	* @param {number} s - The factor that scales `v`.
	* @return {Vector4} A reference to this vector.
	*/
	addScaledVector(v, s) {
		this.x += v.x * s;
		this.y += v.y * s;
		this.z += v.z * s;
		this.w += v.w * s;
		return this;
	}
	/**
	* Subtracts the given vector from this instance.
	*
	* @param {Vector4} v - The vector to subtract.
	* @return {Vector4} A reference to this vector.
	*/
	sub(v) {
		this.x -= v.x;
		this.y -= v.y;
		this.z -= v.z;
		this.w -= v.w;
		return this;
	}
	/**
	* Subtracts the given scalar value from all components of this instance.
	*
	* @param {number} s - The scalar to subtract.
	* @return {Vector4} A reference to this vector.
	*/
	subScalar(s) {
		this.x -= s;
		this.y -= s;
		this.z -= s;
		this.w -= s;
		return this;
	}
	/**
	* Subtracts the given vectors and stores the result in this instance.
	*
	* @param {Vector4} a - The first vector.
	* @param {Vector4} b - The second vector.
	* @return {Vector4} A reference to this vector.
	*/
	subVectors(a, b) {
		this.x = a.x - b.x;
		this.y = a.y - b.y;
		this.z = a.z - b.z;
		this.w = a.w - b.w;
		return this;
	}
	/**
	* Multiplies the given vector with this instance.
	*
	* @param {Vector4} v - The vector to multiply.
	* @return {Vector4} A reference to this vector.
	*/
	multiply(v) {
		this.x *= v.x;
		this.y *= v.y;
		this.z *= v.z;
		this.w *= v.w;
		return this;
	}
	/**
	* Multiplies the given scalar value with all components of this instance.
	*
	* @param {number} scalar - The scalar to multiply.
	* @return {Vector4} A reference to this vector.
	*/
	multiplyScalar(scalar) {
		this.x *= scalar;
		this.y *= scalar;
		this.z *= scalar;
		this.w *= scalar;
		return this;
	}
	/**
	* Multiplies this vector with the given 4x4 matrix.
	*
	* @param {Matrix4} m - The 4x4 matrix.
	* @return {Vector4} A reference to this vector.
	*/
	applyMatrix4(m) {
		const x = this.x, y = this.y, z = this.z, w = this.w;
		const e = m.elements;
		this.x = e[0] * x + e[4] * y + e[8] * z + e[12] * w;
		this.y = e[1] * x + e[5] * y + e[9] * z + e[13] * w;
		this.z = e[2] * x + e[6] * y + e[10] * z + e[14] * w;
		this.w = e[3] * x + e[7] * y + e[11] * z + e[15] * w;
		return this;
	}
	/**
	* Divides this instance by the given vector.
	*
	* @param {Vector4} v - The vector to divide.
	* @return {Vector4} A reference to this vector.
	*/
	divide(v) {
		this.x /= v.x;
		this.y /= v.y;
		this.z /= v.z;
		this.w /= v.w;
		return this;
	}
	/**
	* Divides this vector by the given scalar.
	*
	* @param {number} scalar - The scalar to divide.
	* @return {Vector4} A reference to this vector.
	*/
	divideScalar(scalar) {
		return this.multiplyScalar(1 / scalar);
	}
	/**
	* Sets the x, y and z components of this
	* vector to the quaternion's axis and w to the angle.
	*
	* @param {Quaternion} q - The Quaternion to set.
	* @return {Vector4} A reference to this vector.
	*/
	setAxisAngleFromQuaternion(q) {
		this.w = 2 * Math.acos(q.w);
		const s = Math.sqrt(1 - q.w * q.w);
		if (s < 1e-4) {
			this.x = 1;
			this.y = 0;
			this.z = 0;
		} else {
			this.x = q.x / s;
			this.y = q.y / s;
			this.z = q.z / s;
		}
		return this;
	}
	/**
	* Sets the x, y and z components of this
	* vector to the axis of rotation and w to the angle.
	*
	* @param {Matrix4} m - A 4x4 matrix of which the upper left 3x3 matrix is a pure rotation matrix.
	* @return {Vector4} A reference to this vector.
	*/
	setAxisAngleFromRotationMatrix(m) {
		let angle, x, y, z;
		const epsilon = .01, epsilon2 = .1, te = m.elements, m11 = te[0], m12 = te[4], m13 = te[8], m21 = te[1], m22 = te[5], m23 = te[9], m31 = te[2], m32 = te[6], m33 = te[10];
		if (Math.abs(m12 - m21) < epsilon && Math.abs(m13 - m31) < epsilon && Math.abs(m23 - m32) < epsilon) {
			if (Math.abs(m12 + m21) < epsilon2 && Math.abs(m13 + m31) < epsilon2 && Math.abs(m23 + m32) < epsilon2 && Math.abs(m11 + m22 + m33 - 3) < epsilon2) {
				this.set(1, 0, 0, 0);
				return this;
			}
			angle = Math.PI;
			const xx = (m11 + 1) / 2;
			const yy = (m22 + 1) / 2;
			const zz = (m33 + 1) / 2;
			const xy = (m12 + m21) / 4;
			const xz = (m13 + m31) / 4;
			const yz = (m23 + m32) / 4;
			if (xx > yy && xx > zz) {
				if (xx < epsilon) {
					x = 0;
					y = .707106781;
					z = .707106781;
				} else {
					x = Math.sqrt(xx);
					y = xy / x;
					z = xz / x;
				}
			} else if (yy > zz) {
				if (yy < epsilon) {
					x = .707106781;
					y = 0;
					z = .707106781;
				} else {
					y = Math.sqrt(yy);
					x = xy / y;
					z = yz / y;
				}
			} else if (zz < epsilon) {
				x = .707106781;
				y = .707106781;
				z = 0;
			} else {
				z = Math.sqrt(zz);
				x = xz / z;
				y = yz / z;
			}
			this.set(x, y, z, angle);
			return this;
		}
		let s = Math.sqrt((m32 - m23) * (m32 - m23) + (m13 - m31) * (m13 - m31) + (m21 - m12) * (m21 - m12));
		if (Math.abs(s) < .001) s = 1;
		this.x = (m32 - m23) / s;
		this.y = (m13 - m31) / s;
		this.z = (m21 - m12) / s;
		this.w = Math.acos((m11 + m22 + m33 - 1) / 2);
		return this;
	}
	/**
	* Sets the vector components to the position elements of the
	* given transformation matrix.
	*
	* @param {Matrix4} m - The 4x4 matrix.
	* @return {Vector4} A reference to this vector.
	*/
	setFromMatrixPosition(m) {
		const e = m.elements;
		this.x = e[12];
		this.y = e[13];
		this.z = e[14];
		this.w = e[15];
		return this;
	}
	/**
	* If this vector's x, y, z or w value is greater than the given vector's x, y, z or w
	* value, replace that value with the corresponding min value.
	*
	* @param {Vector4} v - The vector.
	* @return {Vector4} A reference to this vector.
	*/
	min(v) {
		this.x = Math.min(this.x, v.x);
		this.y = Math.min(this.y, v.y);
		this.z = Math.min(this.z, v.z);
		this.w = Math.min(this.w, v.w);
		return this;
	}
	/**
	* If this vector's x, y, z or w value is less than the given vector's x, y, z or w
	* value, replace that value with the corresponding max value.
	*
	* @param {Vector4} v - The vector.
	* @return {Vector4} A reference to this vector.
	*/
	max(v) {
		this.x = Math.max(this.x, v.x);
		this.y = Math.max(this.y, v.y);
		this.z = Math.max(this.z, v.z);
		this.w = Math.max(this.w, v.w);
		return this;
	}
	/**
	* If this vector's x, y, z or w value is greater than the max vector's x, y, z or w
	* value, it is replaced by the corresponding value.
	* If this vector's x, y, z or w value is less than the min vector's x, y, z or w value,
	* it is replaced by the corresponding value.
	*
	* @param {Vector4} min - The minimum x, y and z values.
	* @param {Vector4} max - The maximum x, y and z values in the desired range.
	* @return {Vector4} A reference to this vector.
	*/
	clamp(min, max) {
		this.x = clamp(this.x, min.x, max.x);
		this.y = clamp(this.y, min.y, max.y);
		this.z = clamp(this.z, min.z, max.z);
		this.w = clamp(this.w, min.w, max.w);
		return this;
	}
	/**
	* If this vector's x, y, z or w values are greater than the max value, they are
	* replaced by the max value.
	* If this vector's x, y, z or w values are less than the min value, they are
	* replaced by the min value.
	*
	* @param {number} minVal - The minimum value the components will be clamped to.
	* @param {number} maxVal - The maximum value the components will be clamped to.
	* @return {Vector4} A reference to this vector.
	*/
	clampScalar(minVal, maxVal) {
		this.x = clamp(this.x, minVal, maxVal);
		this.y = clamp(this.y, minVal, maxVal);
		this.z = clamp(this.z, minVal, maxVal);
		this.w = clamp(this.w, minVal, maxVal);
		return this;
	}
	/**
	* If this vector's length is greater than the max value, it is replaced by
	* the max value.
	* If this vector's length is less than the min value, it is replaced by the
	* min value.
	*
	* @param {number} min - The minimum value the vector length will be clamped to.
	* @param {number} max - The maximum value the vector length will be clamped to.
	* @return {Vector4} A reference to this vector.
	*/
	clampLength(min, max) {
		const length = this.length();
		return this.divideScalar(length || 1).multiplyScalar(clamp(length, min, max));
	}
	/**
	* The components of this vector are rounded down to the nearest integer value.
	*
	* @return {Vector4} A reference to this vector.
	*/
	floor() {
		this.x = Math.floor(this.x);
		this.y = Math.floor(this.y);
		this.z = Math.floor(this.z);
		this.w = Math.floor(this.w);
		return this;
	}
	/**
	* The components of this vector are rounded up to the nearest integer value.
	*
	* @return {Vector4} A reference to this vector.
	*/
	ceil() {
		this.x = Math.ceil(this.x);
		this.y = Math.ceil(this.y);
		this.z = Math.ceil(this.z);
		this.w = Math.ceil(this.w);
		return this;
	}
	/**
	* The components of this vector are rounded to the nearest integer value
	*
	* @return {Vector4} A reference to this vector.
	*/
	round() {
		this.x = Math.round(this.x);
		this.y = Math.round(this.y);
		this.z = Math.round(this.z);
		this.w = Math.round(this.w);
		return this;
	}
	/**
	* The components of this vector are rounded towards zero (up if negative,
	* down if positive) to an integer value.
	*
	* @return {Vector4} A reference to this vector.
	*/
	roundToZero() {
		this.x = Math.trunc(this.x);
		this.y = Math.trunc(this.y);
		this.z = Math.trunc(this.z);
		this.w = Math.trunc(this.w);
		return this;
	}
	/**
	* Inverts this vector - i.e. sets x = -x, y = -y, z = -z, w = -w.
	*
	* @return {Vector4} A reference to this vector.
	*/
	negate() {
		this.x = -this.x;
		this.y = -this.y;
		this.z = -this.z;
		this.w = -this.w;
		return this;
	}
	/**
	* Calculates the dot product of the given vector with this instance.
	*
	* @param {Vector4} v - The vector to compute the dot product with.
	* @return {number} The result of the dot product.
	*/
	dot(v) {
		return this.x * v.x + this.y * v.y + this.z * v.z + this.w * v.w;
	}
	/**
	* Computes the square of the Euclidean length (straight-line length) from
	* (0, 0, 0, 0) to (x, y, z, w). If you are comparing the lengths of vectors, you should
	* compare the length squared instead as it is slightly more efficient to calculate.
	*
	* @return {number} The square length of this vector.
	*/
	lengthSq() {
		return this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w;
	}
	/**
	* Computes the  Euclidean length (straight-line length) from (0, 0, 0, 0) to (x, y, z, w).
	*
	* @return {number} The length of this vector.
	*/
	length() {
		return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w);
	}
	/**
	* Computes the Manhattan length of this vector.
	*
	* @return {number} The length of this vector.
	*/
	manhattanLength() {
		return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z) + Math.abs(this.w);
	}
	/**
	* Converts this vector to a unit vector - that is, sets it equal to a vector
	* with the same direction as this one, but with a vector length of `1`.
	*
	* @return {Vector4} A reference to this vector.
	*/
	normalize() {
		return this.divideScalar(this.length() || 1);
	}
	/**
	* Sets this vector to a vector with the same direction as this one, but
	* with the specified length.
	*
	* @param {number} length - The new length of this vector.
	* @return {Vector4} A reference to this vector.
	*/
	setLength(length) {
		return this.normalize().multiplyScalar(length);
	}
	/**
	* Linearly interpolates between the given vector and this instance, where
	* alpha is the percent distance along the line - alpha = 0 will be this
	* vector, and alpha = 1 will be the given one.
	*
	* @param {Vector4} v - The vector to interpolate towards.
	* @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
	* @return {Vector4} A reference to this vector.
	*/
	lerp(v, alpha) {
		this.x += (v.x - this.x) * alpha;
		this.y += (v.y - this.y) * alpha;
		this.z += (v.z - this.z) * alpha;
		this.w += (v.w - this.w) * alpha;
		return this;
	}
	/**
	* Linearly interpolates between the given vectors, where alpha is the percent
	* distance along the line - alpha = 0 will be first vector, and alpha = 1 will
	* be the second one. The result is stored in this instance.
	*
	* @param {Vector4} v1 - The first vector.
	* @param {Vector4} v2 - The second vector.
	* @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
	* @return {Vector4} A reference to this vector.
	*/
	lerpVectors(v1, v2, alpha) {
		this.x = v1.x + (v2.x - v1.x) * alpha;
		this.y = v1.y + (v2.y - v1.y) * alpha;
		this.z = v1.z + (v2.z - v1.z) * alpha;
		this.w = v1.w + (v2.w - v1.w) * alpha;
		return this;
	}
	/**
	* Returns `true` if this vector is equal with the given one.
	*
	* @param {Vector4} v - The vector to test for equality.
	* @return {boolean} Whether this vector is equal with the given one.
	*/
	equals(v) {
		return v.x === this.x && v.y === this.y && v.z === this.z && v.w === this.w;
	}
	/**
	* Sets this vector's x value to be `array[ offset ]`, y value to be `array[ offset + 1 ]`,
	* z value to be `array[ offset + 2 ]`, w value to be `array[ offset + 3 ]`.
	*
	* @param {Array<number>} array - An array holding the vector component values.
	* @param {number} [offset=0] - The offset into the array.
	* @return {Vector4} A reference to this vector.
	*/
	fromArray(array, offset = 0) {
		this.x = array[offset];
		this.y = array[offset + 1];
		this.z = array[offset + 2];
		this.w = array[offset + 3];
		return this;
	}
	/**
	* Writes the components of this vector to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number>} [array=[]] - The target array holding the vector components.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number>} The vector components.
	*/
	toArray(array = [], offset = 0) {
		array[offset] = this.x;
		array[offset + 1] = this.y;
		array[offset + 2] = this.z;
		array[offset + 3] = this.w;
		return array;
	}
	/**
	* Sets the components of this vector from the given buffer attribute.
	*
	* @param {BufferAttribute} attribute - The buffer attribute holding vector data.
	* @param {number} index - The index into the attribute.
	* @return {Vector4} A reference to this vector.
	*/
	fromBufferAttribute(attribute, index) {
		this.x = attribute.getX(index);
		this.y = attribute.getY(index);
		this.z = attribute.getZ(index);
		this.w = attribute.getW(index);
		return this;
	}
	/**
	* Sets each component of this vector to a pseudo-random value between `0` and
	* `1`, excluding `1`.
	*
	* @return {Vector4} A reference to this vector.
	*/
	random() {
		this.x = Math.random();
		this.y = Math.random();
		this.z = Math.random();
		this.w = Math.random();
		return this;
	}
	*[Symbol.iterator]() {
		yield this.x;
		yield this.y;
		yield this.z;
		yield this.w;
	}
};
/**
* Represents a 4x4 matrix.
*
* The most common use of a 4x4 matrix in 3D computer graphics is as a transformation matrix.
* For an introduction to transformation matrices as used in WebGL, check out [this tutorial](https://www.opengl-tutorial.org/beginners-tutorials/tutorial-3-matrices)
*
* This allows a 3D vector representing a point in 3D space to undergo
* transformations such as translation, rotation, shear, scale, reflection,
* orthogonal or perspective projection and so on, by being multiplied by the
* matrix. This is known as `applying` the matrix to the vector.
*
* A Note on Row-Major and Column-Major Ordering:
*
* The constructor and {@link Matrix3#set} method take arguments in
* [row-major](https://en.wikipedia.org/wiki/Row-_and_column-major_order#Column-major_order)
* order, while internally they are stored in the {@link Matrix3#elements} array in column-major order.
* This means that calling:
* ```js
* const m = new THREE.Matrix4();
* m.set( 11, 12, 13, 14,
*        21, 22, 23, 24,
*        31, 32, 33, 34,
*        41, 42, 43, 44 );
* ```
* will result in the elements array containing:
* ```js
* m.elements = [ 11, 21, 31, 41,
*                12, 22, 32, 42,
*                13, 23, 33, 43,
*                14, 24, 34, 44 ];
* ```
* and internally all calculations are performed using column-major ordering.
* However, as the actual ordering makes no difference mathematically and
* most people are used to thinking about matrices in row-major order, the
* three.js documentation shows matrices in row-major order. Just bear in
* mind that if you are reading the source code, you'll have to take the
* transpose of any matrices outlined here to make sense of the calculations.
*/
var Matrix4 = class Matrix4 {
	static {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.prototype.isMatrix4 = true;
	}
	/**
	* Constructs a new 4x4 matrix. The arguments are supposed to be
	* in row-major order. If no arguments are provided, the constructor
	* initializes the matrix as an identity matrix.
	*
	* @param {number} [n11] - 1-1 matrix element.
	* @param {number} [n12] - 1-2 matrix element.
	* @param {number} [n13] - 1-3 matrix element.
	* @param {number} [n14] - 1-4 matrix element.
	* @param {number} [n21] - 2-1 matrix element.
	* @param {number} [n22] - 2-2 matrix element.
	* @param {number} [n23] - 2-3 matrix element.
	* @param {number} [n24] - 2-4 matrix element.
	* @param {number} [n31] - 3-1 matrix element.
	* @param {number} [n32] - 3-2 matrix element.
	* @param {number} [n33] - 3-3 matrix element.
	* @param {number} [n34] - 3-4 matrix element.
	* @param {number} [n41] - 4-1 matrix element.
	* @param {number} [n42] - 4-2 matrix element.
	* @param {number} [n43] - 4-3 matrix element.
	* @param {number} [n44] - 4-4 matrix element.
	*/
	constructor(n11, n12, n13, n14, n21, n22, n23, n24, n31, n32, n33, n34, n41, n42, n43, n44) {
		/**
		* A column-major list of matrix values.
		*
		* @type {Array<number>}
		*/
		this.elements = [
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1
		];
		if (n11 !== void 0) this.set(n11, n12, n13, n14, n21, n22, n23, n24, n31, n32, n33, n34, n41, n42, n43, n44);
	}
	/**
	* Sets the elements of the matrix.The arguments are supposed to be
	* in row-major order.
	*
	* @param {number} [n11] - 1-1 matrix element.
	* @param {number} [n12] - 1-2 matrix element.
	* @param {number} [n13] - 1-3 matrix element.
	* @param {number} [n14] - 1-4 matrix element.
	* @param {number} [n21] - 2-1 matrix element.
	* @param {number} [n22] - 2-2 matrix element.
	* @param {number} [n23] - 2-3 matrix element.
	* @param {number} [n24] - 2-4 matrix element.
	* @param {number} [n31] - 3-1 matrix element.
	* @param {number} [n32] - 3-2 matrix element.
	* @param {number} [n33] - 3-3 matrix element.
	* @param {number} [n34] - 3-4 matrix element.
	* @param {number} [n41] - 4-1 matrix element.
	* @param {number} [n42] - 4-2 matrix element.
	* @param {number} [n43] - 4-3 matrix element.
	* @param {number} [n44] - 4-4 matrix element.
	* @return {Matrix4} A reference to this matrix.
	*/
	set(n11, n12, n13, n14, n21, n22, n23, n24, n31, n32, n33, n34, n41, n42, n43, n44) {
		const te = this.elements;
		te[0] = n11;
		te[4] = n12;
		te[8] = n13;
		te[12] = n14;
		te[1] = n21;
		te[5] = n22;
		te[9] = n23;
		te[13] = n24;
		te[2] = n31;
		te[6] = n32;
		te[10] = n33;
		te[14] = n34;
		te[3] = n41;
		te[7] = n42;
		te[11] = n43;
		te[15] = n44;
		return this;
	}
	/**
	* Sets this matrix to the 4x4 identity matrix.
	*
	* @return {Matrix4} A reference to this matrix.
	*/
	identity() {
		this.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Returns a matrix with copied values from this instance.
	*
	* @return {Matrix4} A clone of this instance.
	*/
	clone() {
		return new Matrix4().fromArray(this.elements);
	}
	/**
	* Copies the values of the given matrix to this instance.
	*
	* @param {Matrix4} m - The matrix to copy.
	* @return {Matrix4} A reference to this matrix.
	*/
	copy(m) {
		const te = this.elements;
		const me = m.elements;
		te[0] = me[0];
		te[1] = me[1];
		te[2] = me[2];
		te[3] = me[3];
		te[4] = me[4];
		te[5] = me[5];
		te[6] = me[6];
		te[7] = me[7];
		te[8] = me[8];
		te[9] = me[9];
		te[10] = me[10];
		te[11] = me[11];
		te[12] = me[12];
		te[13] = me[13];
		te[14] = me[14];
		te[15] = me[15];
		return this;
	}
	/**
	* Copies the translation component of the given matrix
	* into this matrix's translation component.
	*
	* @param {Matrix4} m - The matrix to copy the translation component.
	* @return {Matrix4} A reference to this matrix.
	*/
	copyPosition(m) {
		const te = this.elements, me = m.elements;
		te[12] = me[12];
		te[13] = me[13];
		te[14] = me[14];
		return this;
	}
	/**
	* Set the upper 3x3 elements of this matrix to the values of given 3x3 matrix.
	*
	* @param {Matrix3} m - The 3x3 matrix.
	* @return {Matrix4} A reference to this matrix.
	*/
	setFromMatrix3(m) {
		const me = m.elements;
		this.set(me[0], me[3], me[6], 0, me[1], me[4], me[7], 0, me[2], me[5], me[8], 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Extracts the basis vectors of this matrix into the three vectors provided.
	*
	* @param {Vector3} xAxis - The basis's x axis.
	* @param {Vector3} yAxis - The basis's y axis.
	* @param {Vector3} zAxis - The basis's z axis.
	* @return {Matrix4} A reference to this matrix.
	*/
	extractBasis(xAxis, yAxis, zAxis) {
		if (this.determinantAffine() === 0) {
			xAxis.set(1, 0, 0);
			yAxis.set(0, 1, 0);
			zAxis.set(0, 0, 1);
			return this;
		}
		xAxis.setFromMatrixColumn(this, 0);
		yAxis.setFromMatrixColumn(this, 1);
		zAxis.setFromMatrixColumn(this, 2);
		return this;
	}
	/**
	* Sets the given basis vectors to this matrix.
	*
	* @param {Vector3} xAxis - The basis's x axis.
	* @param {Vector3} yAxis - The basis's y axis.
	* @param {Vector3} zAxis - The basis's z axis.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeBasis(xAxis, yAxis, zAxis) {
		this.set(xAxis.x, yAxis.x, zAxis.x, 0, xAxis.y, yAxis.y, zAxis.y, 0, xAxis.z, yAxis.z, zAxis.z, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Extracts the rotation component of the given matrix
	* into this matrix's rotation component.
	*
	* Note: This method does not support reflection matrices.
	*
	* @param {Matrix4} m - The matrix.
	* @return {Matrix4} A reference to this matrix.
	*/
	extractRotation(m) {
		if (m.determinantAffine() === 0) return this.identity();
		const te = this.elements;
		const me = m.elements;
		const scaleX = 1 / _v1$7.setFromMatrixColumn(m, 0).length();
		const scaleY = 1 / _v1$7.setFromMatrixColumn(m, 1).length();
		const scaleZ = 1 / _v1$7.setFromMatrixColumn(m, 2).length();
		te[0] = me[0] * scaleX;
		te[1] = me[1] * scaleX;
		te[2] = me[2] * scaleX;
		te[3] = 0;
		te[4] = me[4] * scaleY;
		te[5] = me[5] * scaleY;
		te[6] = me[6] * scaleY;
		te[7] = 0;
		te[8] = me[8] * scaleZ;
		te[9] = me[9] * scaleZ;
		te[10] = me[10] * scaleZ;
		te[11] = 0;
		te[12] = 0;
		te[13] = 0;
		te[14] = 0;
		te[15] = 1;
		return this;
	}
	/**
	* Sets the rotation component (the upper left 3x3 matrix) of this matrix to
	* the rotation specified by the given Euler angles. The rest of
	* the matrix is set to the identity. Depending on the {@link Euler#order},
	* there are six possible outcomes. See [this page](https://en.wikipedia.org/wiki/Euler_angles#Rotation_matrix)
	* for a complete list.
	*
	* @param {Euler} euler - The Euler angles.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeRotationFromEuler(euler) {
		const te = this.elements;
		const x = euler.x, y = euler.y, z = euler.z;
		const a = Math.cos(x), b = Math.sin(x);
		const c = Math.cos(y), d = Math.sin(y);
		const e = Math.cos(z), f = Math.sin(z);
		if (euler.order === "XYZ") {
			const ae = a * e, af = a * f, be = b * e, bf = b * f;
			te[0] = c * e;
			te[4] = -c * f;
			te[8] = d;
			te[1] = af + be * d;
			te[5] = ae - bf * d;
			te[9] = -b * c;
			te[2] = bf - ae * d;
			te[6] = be + af * d;
			te[10] = a * c;
		} else if (euler.order === "YXZ") {
			const ce = c * e, cf = c * f, de = d * e, df = d * f;
			te[0] = ce + df * b;
			te[4] = de * b - cf;
			te[8] = a * d;
			te[1] = a * f;
			te[5] = a * e;
			te[9] = -b;
			te[2] = cf * b - de;
			te[6] = df + ce * b;
			te[10] = a * c;
		} else if (euler.order === "ZXY") {
			const ce = c * e, cf = c * f, de = d * e, df = d * f;
			te[0] = ce - df * b;
			te[4] = -a * f;
			te[8] = de + cf * b;
			te[1] = cf + de * b;
			te[5] = a * e;
			te[9] = df - ce * b;
			te[2] = -a * d;
			te[6] = b;
			te[10] = a * c;
		} else if (euler.order === "ZYX") {
			const ae = a * e, af = a * f, be = b * e, bf = b * f;
			te[0] = c * e;
			te[4] = be * d - af;
			te[8] = ae * d + bf;
			te[1] = c * f;
			te[5] = bf * d + ae;
			te[9] = af * d - be;
			te[2] = -d;
			te[6] = b * c;
			te[10] = a * c;
		} else if (euler.order === "YZX") {
			const ac = a * c, ad = a * d, bc = b * c, bd = b * d;
			te[0] = c * e;
			te[4] = bd - ac * f;
			te[8] = bc * f + ad;
			te[1] = f;
			te[5] = a * e;
			te[9] = -b * e;
			te[2] = -d * e;
			te[6] = ad * f + bc;
			te[10] = ac - bd * f;
		} else if (euler.order === "XZY") {
			const ac = a * c, ad = a * d, bc = b * c, bd = b * d;
			te[0] = c * e;
			te[4] = -f;
			te[8] = d * e;
			te[1] = ac * f + bd;
			te[5] = a * e;
			te[9] = ad * f - bc;
			te[2] = bc * f - ad;
			te[6] = b * e;
			te[10] = bd * f + ac;
		}
		te[3] = 0;
		te[7] = 0;
		te[11] = 0;
		te[12] = 0;
		te[13] = 0;
		te[14] = 0;
		te[15] = 1;
		return this;
	}
	/**
	* Sets the rotation component of this matrix to the rotation specified by
	* the given Quaternion as outlined [here](https://en.wikipedia.org/wiki/Rotation_matrix#Quaternion)
	* The rest of the matrix is set to the identity.
	*
	* @param {Quaternion} q - The Quaternion.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeRotationFromQuaternion(q) {
		return this.compose(_zero, q, _one);
	}
	/**
	* Sets the rotation component of the transformation matrix, looking from `eye` towards
	* `target`, and oriented by the up-direction.
	*
	* @param {Vector3} eye - The eye vector.
	* @param {Vector3} target - The target vector.
	* @param {Vector3} up - The up vector.
	* @return {Matrix4} A reference to this matrix.
	*/
	lookAt(eye, target, up) {
		const te = this.elements;
		_z.subVectors(eye, target);
		if (_z.lengthSq() === 0) _z.z = 1;
		_z.normalize();
		_x.crossVectors(up, _z);
		if (_x.lengthSq() === 0) {
			if (Math.abs(up.z) === 1) _z.x += 1e-4;
			else _z.z += 1e-4;
			_z.normalize();
			_x.crossVectors(up, _z);
		}
		_x.normalize();
		_y.crossVectors(_z, _x);
		te[0] = _x.x;
		te[4] = _y.x;
		te[8] = _z.x;
		te[1] = _x.y;
		te[5] = _y.y;
		te[9] = _z.y;
		te[2] = _x.z;
		te[6] = _y.z;
		te[10] = _z.z;
		return this;
	}
	/**
	* Post-multiplies this matrix by the given 4x4 matrix.
	*
	* @param {Matrix4} m - The matrix to multiply with.
	* @return {Matrix4} A reference to this matrix.
	*/
	multiply(m) {
		return this.multiplyMatrices(this, m);
	}
	/**
	* Pre-multiplies this matrix by the given 4x4 matrix.
	*
	* @param {Matrix4} m - The matrix to multiply with.
	* @return {Matrix4} A reference to this matrix.
	*/
	premultiply(m) {
		return this.multiplyMatrices(m, this);
	}
	/**
	* Multiples the given 4x4 matrices and stores the result
	* in this matrix.
	*
	* @param {Matrix4} a - The first matrix.
	* @param {Matrix4} b - The second matrix.
	* @return {Matrix4} A reference to this matrix.
	*/
	multiplyMatrices(a, b) {
		const ae = a.elements;
		const be = b.elements;
		const te = this.elements;
		const a11 = ae[0], a12 = ae[4], a13 = ae[8], a14 = ae[12];
		const a21 = ae[1], a22 = ae[5], a23 = ae[9], a24 = ae[13];
		const a31 = ae[2], a32 = ae[6], a33 = ae[10], a34 = ae[14];
		const a41 = ae[3], a42 = ae[7], a43 = ae[11], a44 = ae[15];
		const b11 = be[0], b12 = be[4], b13 = be[8], b14 = be[12];
		const b21 = be[1], b22 = be[5], b23 = be[9], b24 = be[13];
		const b31 = be[2], b32 = be[6], b33 = be[10], b34 = be[14];
		const b41 = be[3], b42 = be[7], b43 = be[11], b44 = be[15];
		te[0] = a11 * b11 + a12 * b21 + a13 * b31 + a14 * b41;
		te[4] = a11 * b12 + a12 * b22 + a13 * b32 + a14 * b42;
		te[8] = a11 * b13 + a12 * b23 + a13 * b33 + a14 * b43;
		te[12] = a11 * b14 + a12 * b24 + a13 * b34 + a14 * b44;
		te[1] = a21 * b11 + a22 * b21 + a23 * b31 + a24 * b41;
		te[5] = a21 * b12 + a22 * b22 + a23 * b32 + a24 * b42;
		te[9] = a21 * b13 + a22 * b23 + a23 * b33 + a24 * b43;
		te[13] = a21 * b14 + a22 * b24 + a23 * b34 + a24 * b44;
		te[2] = a31 * b11 + a32 * b21 + a33 * b31 + a34 * b41;
		te[6] = a31 * b12 + a32 * b22 + a33 * b32 + a34 * b42;
		te[10] = a31 * b13 + a32 * b23 + a33 * b33 + a34 * b43;
		te[14] = a31 * b14 + a32 * b24 + a33 * b34 + a34 * b44;
		te[3] = a41 * b11 + a42 * b21 + a43 * b31 + a44 * b41;
		te[7] = a41 * b12 + a42 * b22 + a43 * b32 + a44 * b42;
		te[11] = a41 * b13 + a42 * b23 + a43 * b33 + a44 * b43;
		te[15] = a41 * b14 + a42 * b24 + a43 * b34 + a44 * b44;
		return this;
	}
	/**
	* Multiplies every component of the matrix by the given scalar.
	*
	* @param {number} s - The scalar.
	* @return {Matrix4} A reference to this matrix.
	*/
	multiplyScalar(s) {
		const te = this.elements;
		te[0] *= s;
		te[4] *= s;
		te[8] *= s;
		te[12] *= s;
		te[1] *= s;
		te[5] *= s;
		te[9] *= s;
		te[13] *= s;
		te[2] *= s;
		te[6] *= s;
		te[10] *= s;
		te[14] *= s;
		te[3] *= s;
		te[7] *= s;
		te[11] *= s;
		te[15] *= s;
		return this;
	}
	/**
	* Computes and returns the determinant of this matrix.
	*
	* @return {number} The determinant.
	*/
	determinant() {
		const te = this.elements;
		const n11 = te[0], n12 = te[4], n13 = te[8], n14 = te[12];
		const n21 = te[1], n22 = te[5], n23 = te[9], n24 = te[13];
		const n31 = te[2], n32 = te[6], n33 = te[10], n34 = te[14];
		const n41 = te[3], n42 = te[7], n43 = te[11], n44 = te[15];
		const t11 = n23 * n34 - n24 * n33;
		const t12 = n22 * n34 - n24 * n32;
		const t13 = n22 * n33 - n23 * n32;
		const t21 = n21 * n34 - n24 * n31;
		const t22 = n21 * n33 - n23 * n31;
		const t23 = n21 * n32 - n22 * n31;
		return n11 * (n42 * t11 - n43 * t12 + n44 * t13) - n12 * (n41 * t11 - n43 * t21 + n44 * t22) + n13 * (n41 * t12 - n42 * t21 + n44 * t23) - n14 * (n41 * t13 - n42 * t22 + n43 * t23);
	}
	/**
	* Computes and returns the determinant of the 4x4 matrix, but assumes the
	* matrix is affine, saving some computations.
	*
	* For affine matrices (like an object's world matrix), this value equals the
	* full 4x4 {@link Matrix4#determinant} but is cheaper to compute.
	*
	* Assumes the bottom row is [0, 0, 0, 1].
	*
	* @return {number} The determinant of the matrix.
	*/
	determinantAffine() {
		const te = this.elements;
		const n11 = te[0], n12 = te[4], n13 = te[8];
		const n21 = te[1], n22 = te[5], n23 = te[9];
		const n31 = te[2], n32 = te[6], n33 = te[10];
		return n11 * (n22 * n33 - n23 * n32) - n12 * (n21 * n33 - n23 * n31) + n13 * (n21 * n32 - n22 * n31);
	}
	/**
	* Transposes this matrix in place.
	*
	* @return {Matrix4} A reference to this matrix.
	*/
	transpose() {
		const te = this.elements;
		let tmp;
		tmp = te[1];
		te[1] = te[4];
		te[4] = tmp;
		tmp = te[2];
		te[2] = te[8];
		te[8] = tmp;
		tmp = te[6];
		te[6] = te[9];
		te[9] = tmp;
		tmp = te[3];
		te[3] = te[12];
		te[12] = tmp;
		tmp = te[7];
		te[7] = te[13];
		te[13] = tmp;
		tmp = te[11];
		te[11] = te[14];
		te[14] = tmp;
		return this;
	}
	/**
	* Sets the position component for this matrix from the given vector,
	* without affecting the rest of the matrix.
	*
	* @param {number|Vector3} x - The x component of the vector or alternatively the vector object.
	* @param {number} y - The y component of the vector.
	* @param {number} z - The z component of the vector.
	* @return {Matrix4} A reference to this matrix.
	*/
	setPosition(x, y, z) {
		const te = this.elements;
		if (x.isVector3) {
			te[12] = x.x;
			te[13] = x.y;
			te[14] = x.z;
		} else {
			te[12] = x;
			te[13] = y;
			te[14] = z;
		}
		return this;
	}
	/**
	* Inverts this matrix, using the [analytic method](https://en.wikipedia.org/wiki/Invertible_matrix#Analytic_solution).
	* You can not invert with a determinant of zero. If you attempt this, the method produces
	* a zero matrix instead.
	*
	* @return {Matrix4} A reference to this matrix.
	*/
	invert() {
		const te = this.elements, n11 = te[0], n21 = te[1], n31 = te[2], n41 = te[3], n12 = te[4], n22 = te[5], n32 = te[6], n42 = te[7], n13 = te[8], n23 = te[9], n33 = te[10], n43 = te[11], n14 = te[12], n24 = te[13], n34 = te[14], n44 = te[15], t1 = n11 * n22 - n21 * n12, t2 = n11 * n32 - n31 * n12, t3 = n11 * n42 - n41 * n12, t4 = n21 * n32 - n31 * n22, t5 = n21 * n42 - n41 * n22, t6 = n31 * n42 - n41 * n32, t7 = n13 * n24 - n23 * n14, t8 = n13 * n34 - n33 * n14, t9 = n13 * n44 - n43 * n14, t10 = n23 * n34 - n33 * n24, t11 = n23 * n44 - n43 * n24, t12 = n33 * n44 - n43 * n34;
		const det = t1 * t12 - t2 * t11 + t3 * t10 + t4 * t9 - t5 * t8 + t6 * t7;
		if (det === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
		const detInv = 1 / det;
		te[0] = (n22 * t12 - n32 * t11 + n42 * t10) * detInv;
		te[1] = (n31 * t11 - n21 * t12 - n41 * t10) * detInv;
		te[2] = (n24 * t6 - n34 * t5 + n44 * t4) * detInv;
		te[3] = (n33 * t5 - n23 * t6 - n43 * t4) * detInv;
		te[4] = (n32 * t9 - n12 * t12 - n42 * t8) * detInv;
		te[5] = (n11 * t12 - n31 * t9 + n41 * t8) * detInv;
		te[6] = (n34 * t3 - n14 * t6 - n44 * t2) * detInv;
		te[7] = (n13 * t6 - n33 * t3 + n43 * t2) * detInv;
		te[8] = (n12 * t11 - n22 * t9 + n42 * t7) * detInv;
		te[9] = (n21 * t9 - n11 * t11 - n41 * t7) * detInv;
		te[10] = (n14 * t5 - n24 * t3 + n44 * t1) * detInv;
		te[11] = (n23 * t3 - n13 * t5 - n43 * t1) * detInv;
		te[12] = (n22 * t8 - n12 * t10 - n32 * t7) * detInv;
		te[13] = (n11 * t10 - n21 * t8 + n31 * t7) * detInv;
		te[14] = (n24 * t2 - n14 * t4 - n34 * t1) * detInv;
		te[15] = (n13 * t4 - n23 * t2 + n33 * t1) * detInv;
		return this;
	}
	/**
	* Scales each of the first three columns of this matrix by the corresponding component of the given vector.
	*
	* @param {Vector3} v - The scale vector.
	* @return {Matrix4} A reference to this matrix.
	*/
	scale(v) {
		const te = this.elements;
		const x = v.x, y = v.y, z = v.z;
		te[0] *= x;
		te[4] *= y;
		te[8] *= z;
		te[1] *= x;
		te[5] *= y;
		te[9] *= z;
		te[2] *= x;
		te[6] *= y;
		te[10] *= z;
		te[3] *= x;
		te[7] *= y;
		te[11] *= z;
		return this;
	}
	/**
	* Gets the maximum scale value of the three axes.
	*
	* @return {number} The maximum scale.
	*/
	getMaxScaleOnAxis() {
		const te = this.elements;
		const scaleXSq = te[0] * te[0] + te[1] * te[1] + te[2] * te[2];
		const scaleYSq = te[4] * te[4] + te[5] * te[5] + te[6] * te[6];
		const scaleZSq = te[8] * te[8] + te[9] * te[9] + te[10] * te[10];
		return Math.sqrt(Math.max(scaleXSq, scaleYSq, scaleZSq));
	}
	/**
	* Sets this matrix as a translation transform from the given vector.
	*
	* @param {number|Vector3} x - The amount to translate in the X axis or alternatively a translation vector.
	* @param {number} y - The amount to translate in the Y axis.
	* @param {number} z - The amount to translate in the z axis.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeTranslation(x, y, z) {
		if (x.isVector3) this.set(1, 0, 0, x.x, 0, 1, 0, x.y, 0, 0, 1, x.z, 0, 0, 0, 1);
		else this.set(1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a rotational transformation around the X axis by
	* the given angle.
	*
	* @param {number} theta - The rotation in radians.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeRotationX(theta) {
		const c = Math.cos(theta), s = Math.sin(theta);
		this.set(1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a rotational transformation around the Y axis by
	* the given angle.
	*
	* @param {number} theta - The rotation in radians.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeRotationY(theta) {
		const c = Math.cos(theta), s = Math.sin(theta);
		this.set(c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a rotational transformation around the Z axis by
	* the given angle.
	*
	* @param {number} theta - The rotation in radians.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeRotationZ(theta) {
		const c = Math.cos(theta), s = Math.sin(theta);
		this.set(c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a rotational transformation around the given axis by
	* the given angle.
	*
	* @param {Vector3} axis - The normalized rotation axis.
	* @param {number} angle - The rotation in radians.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeRotationAxis(axis, angle) {
		const c = Math.cos(angle);
		const s = Math.sin(angle);
		const t = 1 - c;
		const x = axis.x, y = axis.y, z = axis.z;
		const tx = t * x, ty = t * y;
		this.set(tx * x + c, tx * y - s * z, tx * z + s * y, 0, tx * y + s * z, ty * y + c, ty * z - s * x, 0, tx * z - s * y, ty * z + s * x, t * z * z + c, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a scale transformation.
	*
	* @param {number} x - The amount to scale in the X axis.
	* @param {number} y - The amount to scale in the Y axis.
	* @param {number} z - The amount to scale in the Z axis.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeScale(x, y, z) {
		this.set(x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a shear transformation.
	*
	* @param {number} xy - The amount to shear X by Y.
	* @param {number} xz - The amount to shear X by Z.
	* @param {number} yx - The amount to shear Y by X.
	* @param {number} yz - The amount to shear Y by Z.
	* @param {number} zx - The amount to shear Z by X.
	* @param {number} zy - The amount to shear Z by Y.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeShear(xy, xz, yx, yz, zx, zy) {
		this.set(1, yx, zx, 0, xy, 1, zy, 0, xz, yz, 1, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix to the transformation composed of the given position,
	* rotation (Quaternion) and scale.
	*
	* @param {Vector3} position - The position vector.
	* @param {Quaternion} quaternion - The rotation as a Quaternion.
	* @param {Vector3} scale - The scale vector.
	* @return {Matrix4} A reference to this matrix.
	*/
	compose(position, quaternion, scale) {
		const te = this.elements;
		const x = quaternion._x, y = quaternion._y, z = quaternion._z, w = quaternion._w;
		const x2 = x + x, y2 = y + y, z2 = z + z;
		const xx = x * x2, xy = x * y2, xz = x * z2;
		const yy = y * y2, yz = y * z2, zz = z * z2;
		const wx = w * x2, wy = w * y2, wz = w * z2;
		const sx = scale.x, sy = scale.y, sz = scale.z;
		te[0] = (1 - (yy + zz)) * sx;
		te[1] = (xy + wz) * sx;
		te[2] = (xz - wy) * sx;
		te[3] = 0;
		te[4] = (xy - wz) * sy;
		te[5] = (1 - (xx + zz)) * sy;
		te[6] = (yz + wx) * sy;
		te[7] = 0;
		te[8] = (xz + wy) * sz;
		te[9] = (yz - wx) * sz;
		te[10] = (1 - (xx + yy)) * sz;
		te[11] = 0;
		te[12] = position.x;
		te[13] = position.y;
		te[14] = position.z;
		te[15] = 1;
		return this;
	}
	/**
	* Decomposes this matrix into its position, rotation and scale components
	* and provides the result in the given objects.
	*
	* Note: Not all matrices are decomposable in this way. For example, if an
	* object has a non-uniformly scaled parent, then the object's world matrix
	* may not be decomposable, and this method may not be appropriate.
	*
	* @param {Vector3} position - The position vector.
	* @param {Quaternion} quaternion - The rotation as a Quaternion.
	* @param {Vector3} scale - The scale vector.
	* @return {Matrix4} A reference to this matrix.
	*/
	decompose(position, quaternion, scale) {
		const te = this.elements;
		position.x = te[12];
		position.y = te[13];
		position.z = te[14];
		const det = this.determinantAffine();
		if (det === 0) {
			scale.set(1, 1, 1);
			quaternion.identity();
			return this;
		}
		let sx = _v1$7.set(te[0], te[1], te[2]).length();
		const sy = _v1$7.set(te[4], te[5], te[6]).length();
		const sz = _v1$7.set(te[8], te[9], te[10]).length();
		if (det < 0) sx = -sx;
		_m1$2.copy(this);
		const invSX = 1 / sx;
		const invSY = 1 / sy;
		const invSZ = 1 / sz;
		_m1$2.elements[0] *= invSX;
		_m1$2.elements[1] *= invSX;
		_m1$2.elements[2] *= invSX;
		_m1$2.elements[4] *= invSY;
		_m1$2.elements[5] *= invSY;
		_m1$2.elements[6] *= invSY;
		_m1$2.elements[8] *= invSZ;
		_m1$2.elements[9] *= invSZ;
		_m1$2.elements[10] *= invSZ;
		quaternion.setFromRotationMatrix(_m1$2);
		scale.x = sx;
		scale.y = sy;
		scale.z = sz;
		return this;
	}
	/**
	* Creates a perspective projection matrix. This is used internally by
	* {@link PerspectiveCamera#updateProjectionMatrix}.
	
	* @param {number} left - Left boundary of the viewing frustum at the near plane.
	* @param {number} right - Right boundary of the viewing frustum at the near plane.
	* @param {number} top - Top boundary of the viewing frustum at the near plane.
	* @param {number} bottom - Bottom boundary of the viewing frustum at the near plane.
	* @param {number} near - The distance from the camera to the near plane.
	* @param {number} far - The distance from the camera to the far plane.
	* @param {(WebGLCoordinateSystem|WebGPUCoordinateSystem)} [coordinateSystem=WebGLCoordinateSystem] - The coordinate system.
	* @param {boolean} [reversedDepth=false] - Whether to use a reversed depth.
	* @return {Matrix4} A reference to this matrix.
	*/
	makePerspective(left, right, top, bottom, near, far, coordinateSystem = WebGLCoordinateSystem, reversedDepth = false) {
		const te = this.elements;
		const x = 2 * near / (right - left);
		const y = 2 * near / (top - bottom);
		const a = (right + left) / (right - left);
		const b = (top + bottom) / (top - bottom);
		let c, d;
		if (reversedDepth) {
			c = near / (far - near);
			d = far * near / (far - near);
		} else if (coordinateSystem === 2e3) {
			c = -(far + near) / (far - near);
			d = -2 * far * near / (far - near);
		} else if (coordinateSystem === 2001) {
			c = -far / (far - near);
			d = -far * near / (far - near);
		} else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: " + coordinateSystem);
		te[0] = x;
		te[4] = 0;
		te[8] = a;
		te[12] = 0;
		te[1] = 0;
		te[5] = y;
		te[9] = b;
		te[13] = 0;
		te[2] = 0;
		te[6] = 0;
		te[10] = c;
		te[14] = d;
		te[3] = 0;
		te[7] = 0;
		te[11] = -1;
		te[15] = 0;
		return this;
	}
	/**
	* Creates a orthographic projection matrix. This is used internally by
	* {@link OrthographicCamera#updateProjectionMatrix}.
	
	* @param {number} left - Left boundary of the viewing frustum at the near plane.
	* @param {number} right - Right boundary of the viewing frustum at the near plane.
	* @param {number} top - Top boundary of the viewing frustum at the near plane.
	* @param {number} bottom - Bottom boundary of the viewing frustum at the near plane.
	* @param {number} near - The distance from the camera to the near plane.
	* @param {number} far - The distance from the camera to the far plane.
	* @param {(WebGLCoordinateSystem|WebGPUCoordinateSystem)} [coordinateSystem=WebGLCoordinateSystem] - The coordinate system.
	* @param {boolean} [reversedDepth=false] - Whether to use a reversed depth.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeOrthographic(left, right, top, bottom, near, far, coordinateSystem = WebGLCoordinateSystem, reversedDepth = false) {
		const te = this.elements;
		const x = 2 / (right - left);
		const y = 2 / (top - bottom);
		const a = -(right + left) / (right - left);
		const b = -(top + bottom) / (top - bottom);
		let c, d;
		if (reversedDepth) {
			c = 1 / (far - near);
			d = far / (far - near);
		} else if (coordinateSystem === 2e3) {
			c = -2 / (far - near);
			d = -(far + near) / (far - near);
		} else if (coordinateSystem === 2001) {
			c = -1 / (far - near);
			d = -near / (far - near);
		} else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: " + coordinateSystem);
		te[0] = x;
		te[4] = 0;
		te[8] = 0;
		te[12] = a;
		te[1] = 0;
		te[5] = y;
		te[9] = 0;
		te[13] = b;
		te[2] = 0;
		te[6] = 0;
		te[10] = c;
		te[14] = d;
		te[3] = 0;
		te[7] = 0;
		te[11] = 0;
		te[15] = 1;
		return this;
	}
	/**
	* Returns `true` if this matrix is equal with the given one.
	*
	* @param {Matrix4} matrix - The matrix to test for equality.
	* @return {boolean} Whether this matrix is equal with the given one.
	*/
	equals(matrix) {
		const te = this.elements;
		const me = matrix.elements;
		for (let i = 0; i < 16; i++) if (te[i] !== me[i]) return false;
		return true;
	}
	/**
	* Sets the elements of the matrix from the given array.
	*
	* @param {Array<number>} array - The matrix elements in column-major order.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Matrix4} A reference to this matrix.
	*/
	fromArray(array, offset = 0) {
		for (let i = 0; i < 16; i++) this.elements[i] = array[i + offset];
		return this;
	}
	/**
	* Writes the elements of this matrix to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number>} [array=[]] - The target array holding the matrix elements in column-major order.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number>} The matrix elements in column-major order.
	*/
	toArray(array = [], offset = 0) {
		const te = this.elements;
		array[offset] = te[0];
		array[offset + 1] = te[1];
		array[offset + 2] = te[2];
		array[offset + 3] = te[3];
		array[offset + 4] = te[4];
		array[offset + 5] = te[5];
		array[offset + 6] = te[6];
		array[offset + 7] = te[7];
		array[offset + 8] = te[8];
		array[offset + 9] = te[9];
		array[offset + 10] = te[10];
		array[offset + 11] = te[11];
		array[offset + 12] = te[12];
		array[offset + 13] = te[13];
		array[offset + 14] = te[14];
		array[offset + 15] = te[15];
		return array;
	}
};
const _v1$7 = /*@__PURE__*/ new Vector3();
const _m1$2 = /*@__PURE__*/ new Matrix4();
const _zero = /*@__PURE__*/ new Vector3(0, 0, 0);
const _one = /*@__PURE__*/ new Vector3(1, 1, 1);
const _x = /*@__PURE__*/ new Vector3();
const _y = /*@__PURE__*/ new Vector3();
const _z = /*@__PURE__*/ new Vector3();
const _matrix$2 = /*@__PURE__*/ new Matrix4();
const _quaternion$4 = /*@__PURE__*/ new Quaternion();
/**
* A class representing Euler angles.
*
* Euler angles describe a rotational transformation by rotating an object on
* its various axes in specified amounts per axis, and a specified axis
* order.
*
* Iterating through an instance will yield its components (x, y, z,
* order) in the corresponding order.
*
* ```js
* const a = new THREE.Euler( 0, 1, 1.57, 'XYZ' );
* const b = new THREE.Vector3( 1, 0, 1 );
* b.applyEuler(a);
* ```
*/
var Euler = class Euler {
	/**
	* Constructs a new euler instance.
	*
	* @param {number} [x=0] - The angle of the x axis in radians.
	* @param {number} [y=0] - The angle of the y axis in radians.
	* @param {number} [z=0] - The angle of the z axis in radians.
	* @param {string} [order=Euler.DEFAULT_ORDER] - A string representing the order that the rotations are applied.
	*/
	constructor(x = 0, y = 0, z = 0, order = Euler.DEFAULT_ORDER) {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isEuler = true;
		this._x = x;
		this._y = y;
		this._z = z;
		this._order = order;
	}
	/**
	* The angle of the x axis in radians.
	*
	* @type {number}
	* @default 0
	*/
	get x() {
		return this._x;
	}
	set x(value) {
		this._x = value;
		this._onChangeCallback();
	}
	/**
	* The angle of the y axis in radians.
	*
	* @type {number}
	* @default 0
	*/
	get y() {
		return this._y;
	}
	set y(value) {
		this._y = value;
		this._onChangeCallback();
	}
	/**
	* The angle of the z axis in radians.
	*
	* @type {number}
	* @default 0
	*/
	get z() {
		return this._z;
	}
	set z(value) {
		this._z = value;
		this._onChangeCallback();
	}
	/**
	* A string representing the order that the rotations are applied.
	*
	* @type {string}
	* @default 'XYZ'
	*/
	get order() {
		return this._order;
	}
	set order(value) {
		this._order = value;
		this._onChangeCallback();
	}
	/**
	* Sets the Euler components.
	*
	* @param {number} x - The angle of the x axis in radians.
	* @param {number} y - The angle of the y axis in radians.
	* @param {number} z - The angle of the z axis in radians.
	* @param {string} [order] - A string representing the order that the rotations are applied.
	* @return {Euler} A reference to this Euler instance.
	*/
	set(x, y, z, order = this._order) {
		this._x = x;
		this._y = y;
		this._z = z;
		this._order = order;
		this._onChangeCallback();
		return this;
	}
	/**
	* Returns a new Euler instance with copied values from this instance.
	*
	* @return {Euler} A clone of this instance.
	*/
	clone() {
		return new this.constructor(this._x, this._y, this._z, this._order);
	}
	/**
	* Copies the values of the given Euler instance to this instance.
	*
	* @param {Euler} euler - The Euler instance to copy.
	* @return {Euler} A reference to this Euler instance.
	*/
	copy(euler) {
		this._x = euler._x;
		this._y = euler._y;
		this._z = euler._z;
		this._order = euler._order;
		this._onChangeCallback();
		return this;
	}
	/**
	* Sets the angles of this Euler instance from a pure rotation matrix.
	*
	* @param {Matrix4} m - A 4x4 matrix of which the upper 3x3 of matrix is a pure rotation matrix (i.e. unscaled).
	* @param {string} [order] - A string representing the order that the rotations are applied.
	* @param {boolean} [update=true] - Whether the internal `onChange` callback should be executed or not.
	* @return {Euler} A reference to this Euler instance.
	*/
	setFromRotationMatrix(m, order = this._order, update = true) {
		const te = m.elements;
		const m11 = te[0], m12 = te[4], m13 = te[8];
		const m21 = te[1], m22 = te[5], m23 = te[9];
		const m31 = te[2], m32 = te[6], m33 = te[10];
		switch (order) {
			case "XYZ":
				this._y = Math.asin(clamp(m13, -1, 1));
				if (Math.abs(m13) < .9999999) {
					this._x = Math.atan2(-m23, m33);
					this._z = Math.atan2(-m12, m11);
				} else {
					this._x = Math.atan2(m32, m22);
					this._z = 0;
				}
				break;
			case "YXZ":
				this._x = Math.asin(-clamp(m23, -1, 1));
				if (Math.abs(m23) < .9999999) {
					this._y = Math.atan2(m13, m33);
					this._z = Math.atan2(m21, m22);
				} else {
					this._y = Math.atan2(-m31, m11);
					this._z = 0;
				}
				break;
			case "ZXY":
				this._x = Math.asin(clamp(m32, -1, 1));
				if (Math.abs(m32) < .9999999) {
					this._y = Math.atan2(-m31, m33);
					this._z = Math.atan2(-m12, m22);
				} else {
					this._y = 0;
					this._z = Math.atan2(m21, m11);
				}
				break;
			case "ZYX":
				this._y = Math.asin(-clamp(m31, -1, 1));
				if (Math.abs(m31) < .9999999) {
					this._x = Math.atan2(m32, m33);
					this._z = Math.atan2(m21, m11);
				} else {
					this._x = 0;
					this._z = Math.atan2(-m12, m22);
				}
				break;
			case "YZX":
				this._z = Math.asin(clamp(m21, -1, 1));
				if (Math.abs(m21) < .9999999) {
					this._x = Math.atan2(-m23, m22);
					this._y = Math.atan2(-m31, m11);
				} else {
					this._x = 0;
					this._y = Math.atan2(m13, m33);
				}
				break;
			case "XZY":
				this._z = Math.asin(-clamp(m12, -1, 1));
				if (Math.abs(m12) < .9999999) {
					this._x = Math.atan2(m32, m22);
					this._y = Math.atan2(m13, m11);
				} else {
					this._x = Math.atan2(-m23, m33);
					this._y = 0;
				}
				break;
			default: warn("Euler: .setFromRotationMatrix() encountered an unknown order: " + order);
		}
		this._order = order;
		if (update === true) this._onChangeCallback();
		return this;
	}
	/**
	* Sets the angles of this Euler instance from a normalized quaternion.
	*
	* @param {Quaternion} q - A normalized Quaternion.
	* @param {string} [order] - A string representing the order that the rotations are applied.
	* @param {boolean} [update=true] - Whether the internal `onChange` callback should be executed or not.
	* @return {Euler} A reference to this Euler instance.
	*/
	setFromQuaternion(q, order, update) {
		_matrix$2.makeRotationFromQuaternion(q);
		return this.setFromRotationMatrix(_matrix$2, order, update);
	}
	/**
	* Sets the angles of this Euler instance from the given vector.
	*
	* @param {Vector3} v - The vector.
	* @param {string} [order] - A string representing the order that the rotations are applied.
	* @return {Euler} A reference to this Euler instance.
	*/
	setFromVector3(v, order = this._order) {
		return this.set(v.x, v.y, v.z, order);
	}
	/**
	* Resets the euler angle with a new order by creating a quaternion from this
	* euler angle and then setting this euler angle with the quaternion and the
	* new order.
	*
	* Warning: This discards revolution information.
	*
	* @param {string} [newOrder] - A string representing the new order that the rotations are applied.
	* @return {Euler} A reference to this Euler instance.
	*/
	reorder(newOrder) {
		_quaternion$4.setFromEuler(this);
		return this.setFromQuaternion(_quaternion$4, newOrder);
	}
	/**
	* Returns `true` if this Euler instance is equal with the given one.
	*
	* @param {Euler} euler - The Euler instance to test for equality.
	* @return {boolean} Whether this Euler instance is equal with the given one.
	*/
	equals(euler) {
		return euler._x === this._x && euler._y === this._y && euler._z === this._z && euler._order === this._order;
	}
	/**
	* Sets this Euler instance's components to values from the given array. The first three
	* entries of the array are assign to the x,y and z components. An optional fourth entry
	* defines the Euler order.
	*
	* @param {Array<number,number,number,?string>} array - An array holding the Euler component values.
	* @return {Euler} A reference to this Euler instance.
	*/
	fromArray(array) {
		this._x = array[0];
		this._y = array[1];
		this._z = array[2];
		if (array[3] !== void 0) this._order = array[3];
		this._onChangeCallback();
		return this;
	}
	/**
	* Writes the components of this Euler instance to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number,number,number,string>} [array=[]] - The target array holding the Euler components.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number,number,number,string>} The Euler components.
	*/
	toArray(array = [], offset = 0) {
		array[offset] = this._x;
		array[offset + 1] = this._y;
		array[offset + 2] = this._z;
		array[offset + 3] = this._order;
		return array;
	}
	_onChange(callback) {
		this._onChangeCallback = callback;
		return this;
	}
	_onChangeCallback() {}
	*[Symbol.iterator]() {
		yield this._x;
		yield this._y;
		yield this._z;
		yield this._order;
	}
};
/**
* The default Euler angle order.
*
* @static
* @type {string}
* @default 'XYZ'
*/
Euler.DEFAULT_ORDER = "XYZ";
/**
* A layers object assigns an 3D object to 1 or more of 32
* layers numbered `0` to `31` - internally the layers are stored as a
* bit mask], and by default all 3D objects are a member of layer `0`.
*
* This can be used to control visibility - an object must share a layer with
* a camera to be visible when that camera's view is
* rendered.
*
* All classes that inherit from {@link Object3D} have an `layers` property which
* is an instance of this class.
*/
var Layers = class {
	/**
	* Constructs a new layers instance, with membership
	* initially set to layer `0`.
	*/
	constructor() {
		/**
		* A bit mask storing which of the 32 layers this layers object is currently
		* a member of.
		*
		* @type {number}
		*/
		this.mask = 1;
	}
	/**
	* Sets membership to the given layer, and remove membership all other layers.
	*
	* @param {number} layer - The layer to set.
	*/
	set(layer) {
		this.mask = (1 << layer | 0) >>> 0;
	}
	/**
	* Adds membership of the given layer.
	*
	* @param {number} layer - The layer to enable.
	*/
	enable(layer) {
		this.mask |= 1 << layer | 0;
	}
	/**
	* Adds membership to all layers.
	*/
	enableAll() {
		this.mask = -1;
	}
	/**
	* Toggles the membership of the given layer.
	*
	* @param {number} layer - The layer to toggle.
	*/
	toggle(layer) {
		this.mask ^= 1 << layer | 0;
	}
	/**
	* Removes membership of the given layer.
	*
	* @param {number} layer - The layer to enable.
	*/
	disable(layer) {
		this.mask &= ~(1 << layer | 0);
	}
	/**
	* Removes the membership from all layers.
	*/
	disableAll() {
		this.mask = 0;
	}
	/**
	* Returns `true` if this and the given layers object have at least one
	* layer in common.
	*
	* @param {Layers} layers - The layers to test.
	* @return {boolean } Whether this and the given layers object have at least one layer in common or not.
	*/
	test(layers) {
		return (this.mask & layers.mask) !== 0;
	}
	/**
	* Returns `true` if the given layer is enabled.
	*
	* @param {number} layer - The layer to test.
	* @return {boolean } Whether the given layer is enabled or not.
	*/
	isEnabled(layer) {
		return (this.mask & (1 << layer | 0)) !== 0;
	}
};
let _object3DId = 0;
const _v1$6 = /*@__PURE__*/ new Vector3();
const _q1 = /*@__PURE__*/ new Quaternion();
const _m1$1 = /*@__PURE__*/ new Matrix4();
const _target = /*@__PURE__*/ new Vector3();
const _position$4 = /*@__PURE__*/ new Vector3();
const _scale$3 = /*@__PURE__*/ new Vector3();
const _quaternion$3 = /*@__PURE__*/ new Quaternion();
const _xAxis = /*@__PURE__*/ new Vector3(1, 0, 0);
const _yAxis = /*@__PURE__*/ new Vector3(0, 1, 0);
const _zAxis = /*@__PURE__*/ new Vector3(0, 0, 1);
/**
* Fires when the object has been added to its parent object.
*
* @event Object3D#added
* @type {Object}
*/
const _addedEvent = { type: "added" };
/**
* Fires when the object has been removed from its parent object.
*
* @event Object3D#removed
* @type {Object}
*/
const _removedEvent = { type: "removed" };
/**
* Fires when a new child object has been added.
*
* @event Object3D#childadded
* @type {Object}
*/
const _childaddedEvent = {
	type: "childadded",
	child: null
};
/**
* Fires when a child object has been removed.
*
* @event Object3D#childremoved
* @type {Object}
*/
const _childremovedEvent = {
	type: "childremoved",
	child: null
};
/**
* This is the base class for most objects in three.js and provides a set of
* properties and methods for manipulating objects in 3D space.
*
* @augments EventDispatcher
*/
var Object3D = class Object3D extends EventDispatcher {
	/**
	* Constructs a new 3D object.
	*/
	constructor() {
		super();
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isObject3D = true;
		/**
		* The ID of the 3D object.
		*
		* @name Object3D#id
		* @type {number}
		* @readonly
		*/
		Object.defineProperty(this, "id", { value: _object3DId++ });
		/**
		* The UUID of the 3D object.
		*
		* @type {string}
		* @readonly
		*/
		this.uuid = generateUUID();
		/**
		* The name of the 3D object.
		*
		* @type {string}
		*/
		this.name = "";
		/**
		* The type property is used for detecting the object type
		* in context of serialization/deserialization.
		*
		* @type {string}
		* @readonly
		*/
		this.type = "Object3D";
		/**
		* A reference to the parent object.
		*
		* @type {?Object3D}
		* @default null
		*/
		this.parent = null;
		/**
		* An array holding the child 3D objects of this instance.
		*
		* @type {Array<Object3D>}
		*/
		this.children = [];
		/**
		* Defines the `up` direction of the 3D object which influences
		* the orientation via methods like {@link Object3D#lookAt}.
		*
		* The default values for all 3D objects is defined by `Object3D.DEFAULT_UP`.
		*
		* @type {Vector3}
		*/
		this.up = Object3D.DEFAULT_UP.clone();
		const position = new Vector3();
		const rotation = new Euler();
		const quaternion = new Quaternion();
		const scale = new Vector3(1, 1, 1);
		function onRotationChange() {
			quaternion.setFromEuler(rotation, false);
		}
		function onQuaternionChange() {
			rotation.setFromQuaternion(quaternion, void 0, false);
		}
		rotation._onChange(onRotationChange);
		quaternion._onChange(onQuaternionChange);
		Object.defineProperties(this, {
			/**
			* Represents the object's local position.
			*
			* @name Object3D#position
			* @type {Vector3}
			* @default (0,0,0)
			*/
			position: {
				configurable: true,
				enumerable: true,
				value: position
			},
			/**
			* Represents the object's local rotation as Euler angles, in radians.
			*
			* @name Object3D#rotation
			* @type {Euler}
			* @default (0,0,0)
			*/
			rotation: {
				configurable: true,
				enumerable: true,
				value: rotation
			},
			/**
			* Represents the object's local rotation as Quaternions.
			*
			* @name Object3D#quaternion
			* @type {Quaternion}
			*/
			quaternion: {
				configurable: true,
				enumerable: true,
				value: quaternion
			},
			/**
			* Represents the object's local scale.
			*
			* @name Object3D#scale
			* @type {Vector3}
			* @default (1,1,1)
			*/
			scale: {
				configurable: true,
				enumerable: true,
				value: scale
			},
			/**
			* Represents the object's model-view matrix.
			*
			* @name Object3D#modelViewMatrix
			* @type {Matrix4}
			*/
			modelViewMatrix: { value: new Matrix4() },
			/**
			* Represents the object's normal matrix.
			*
			* @name Object3D#normalMatrix
			* @type {Matrix3}
			*/
			normalMatrix: { value: new Matrix3() }
		});
		/**
		* Represents the object's transformation matrix in local space.
		*
		* @type {Matrix4}
		*/
		this.matrix = new Matrix4();
		/**
		* Represents the object's transformation matrix in world space.
		* If the 3D object has no parent, then it's identical to the local transformation matrix
		*
		* @type {Matrix4}
		*/
		this.matrixWorld = new Matrix4();
		/**
		* When set to `true`, the engine automatically computes the local matrix from position,
		* rotation and scale every frame. If set to `false`, the app is responsible for recomputing
		* the local matrix by calling `updateMatrix()`.
		*
		* The default values for all 3D objects is defined by `Object3D.DEFAULT_MATRIX_AUTO_UPDATE`.
		*
		* @type {boolean}
		* @default true
		*/
		this.matrixAutoUpdate = Object3D.DEFAULT_MATRIX_AUTO_UPDATE;
		/**
		* When set to `true`, the engine automatically computes the world matrix from the current local
		* matrix and the object's transformation hierarchy. If set to `false`, the app is responsible for
		* recomputing the world matrix by directly updating the `matrixWorld` property.
		*
		* The default values for all 3D objects is defined by `Object3D.DEFAULT_MATRIX_WORLD_AUTO_UPDATE`.
		*
		* @type {boolean}
		* @default true
		*/
		this.matrixWorldAutoUpdate = Object3D.DEFAULT_MATRIX_WORLD_AUTO_UPDATE;
		/**
		* When set to `true`, it calculates the world matrix in that frame and resets this property
		* to `false`.
		*
		* @type {boolean}
		* @default false
		*/
		this.matrixWorldNeedsUpdate = false;
		/**
		* The layer membership of the 3D object. The 3D object is only visible if it has
		* at least one layer in common with the camera in use. This property can also be
		* used to filter out unwanted objects in ray-intersection tests when using {@link Raycaster}.
		*
		* @type {Layers}
		*/
		this.layers = new Layers();
		/**
		* When set to `true`, the 3D object gets rendered.
		*
		* @type {boolean}
		* @default true
		*/
		this.visible = true;
		/**
		* When set to `true`, the 3D object gets rendered into shadow maps.
		*
		* @type {boolean}
		* @default false
		*/
		this.castShadow = false;
		/**
		* When set to `true`, the 3D object is affected by shadows in the scene.
		*
		* @type {boolean}
		* @default false
		*/
		this.receiveShadow = false;
		/**
		* When set to `true`, the 3D object is honored by view frustum culling.
		*
		* @type {boolean}
		* @default true
		*/
		this.frustumCulled = true;
		/**
		* This value allows the default rendering order of scene graph objects to be
		* overridden although opaque and transparent objects remain sorted independently.
		* When this property is set for an instance of {@link Group},all descendants
		* objects will be sorted and rendered together. Sorting is from lowest to highest
		* render order.
		*
		* @type {number}
		* @default 0
		*/
		this.renderOrder = 0;
		/**
		* An array holding the animation clips of the 3D object.
		*
		* @type {Array<AnimationClip>}
		*/
		this.animations = [];
		/**
		* Custom depth material to be used when rendering to the depth map. Can only be used
		* in context of meshes. When shadow-casting with a {@link DirectionalLight} or {@link SpotLight},
		* if you are modifying vertex positions in the vertex shader you must specify a custom depth
		* material for proper shadows.
		*
		* Only relevant in context of {@link WebGLRenderer}.
		*
		* @type {(Material|undefined)}
		* @default undefined
		*/
		this.customDepthMaterial = void 0;
		/**
		* Same as {@link Object3D#customDepthMaterial}, but used with {@link PointLight}.
		*
		* Only relevant in context of {@link WebGLRenderer}.
		*
		* @type {(Material|undefined)}
		* @default undefined
		*/
		this.customDistanceMaterial = void 0;
		/**
		* Whether the 3D object is supposed to be static or not. If set to `true`, it means
		* the 3D object is not going to be changed after the first render. This includes
		* geometry and material settings. A static 3D object can be processed by the renderer
		* slightly faster since certain state checks can be bypassed.
		*
		* Only relevant in context of {@link WebGPURenderer}.
		*
		* @type {boolean}
		* @default false
		*/
		this.static = false;
		/**
		* An object that can be used to store custom data about the 3D object. It
		* should not hold references to functions as these will not be cloned.
		*
		* @type {Object}
		*/
		this.userData = {};
		/**
		* The pivot point for rotation and scale transformations.
		* When set, rotation and scale are applied around this point
		* instead of the object's origin.
		*
		* @type {?Vector3}
		* @default null
		*/
		this.pivot = null;
	}
	/**
	* A callback that is executed immediately before a 3D object is rendered to a shadow map.
	*
	* @param {Renderer|WebGLRenderer} renderer - The renderer.
	* @param {Object3D} object - The 3D object.
	* @param {Camera} camera - The camera that is used to render the scene.
	* @param {Camera} shadowCamera - The shadow camera.
	* @param {BufferGeometry} geometry - The 3D object's geometry.
	* @param {Material} depthMaterial - The depth material.
	* @param {Object} group - The geometry group data.
	*/
	onBeforeShadow() {}
	/**
	* A callback that is executed immediately after a 3D object is rendered to a shadow map.
	*
	* @param {Renderer|WebGLRenderer} renderer - The renderer.
	* @param {Object3D} object - The 3D object.
	* @param {Camera} camera - The camera that is used to render the scene.
	* @param {Camera} shadowCamera - The shadow camera.
	* @param {BufferGeometry} geometry - The 3D object's geometry.
	* @param {Material} depthMaterial - The depth material.
	* @param {Object} group - The geometry group data.
	*/
	onAfterShadow() {}
	/**
	* A callback that is executed immediately before a 3D object is rendered.
	*
	* @param {Renderer|WebGLRenderer} renderer - The renderer.
	* @param {Object3D} scene - The scene.
	* @param {Camera} camera - The camera that is used to render the scene.
	* @param {BufferGeometry} geometry - The 3D object's geometry.
	* @param {Material} material - The 3D object's material.
	* @param {Object} group - The geometry group data.
	*/
	onBeforeRender() {}
	/**
	* A callback that is executed immediately after a 3D object is rendered.
	*
	* @param {Renderer|WebGLRenderer} renderer - The renderer.
	* @param {Object3D} scene - The scene.
	* @param {Camera} camera - The camera that is used to render the scene.
	* @param {BufferGeometry} geometry - The 3D object's geometry.
	* @param {Material} material - The 3D object's material.
	* @param {Object} group - The geometry group data.
	*/
	onAfterRender() {}
	/**
	* Applies the given transformation matrix to the object and updates the object's position,
	* rotation and scale.
	*
	* @param {Matrix4} matrix - The transformation matrix.
	*/
	applyMatrix4(matrix) {
		if (this.matrixAutoUpdate) this.updateMatrix();
		this.matrix.premultiply(matrix);
		this.matrix.decompose(this.position, this.quaternion, this.scale);
		if (this.pivot !== null) this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot);
	}
	/**
	* Applies a rotation represented by given the quaternion to the 3D object.
	*
	* @param {Quaternion} q - The quaternion.
	* @return {Object3D} A reference to this instance.
	*/
	applyQuaternion(q) {
		this.quaternion.premultiply(q);
		return this;
	}
	/**
	* Sets the given rotation represented as an axis/angle couple to the 3D object.
	*
	* @param {Vector3} axis - The (normalized) axis vector.
	* @param {number} angle - The angle in radians.
	*/
	setRotationFromAxisAngle(axis, angle) {
		this.quaternion.setFromAxisAngle(axis, angle);
	}
	/**
	* Sets the given rotation represented as Euler angles to the 3D object.
	*
	* @param {Euler} euler - The Euler angles.
	*/
	setRotationFromEuler(euler) {
		this.quaternion.setFromEuler(euler, true);
	}
	/**
	* Sets the given rotation represented as rotation matrix to the 3D object.
	*
	* @param {Matrix4} m - Although a 4x4 matrix is expected, the upper 3x3 portion must be
	* a pure rotation matrix (i.e, unscaled).
	*/
	setRotationFromMatrix(m) {
		this.quaternion.setFromRotationMatrix(m);
	}
	/**
	* Sets the given rotation represented as a Quaternion to the 3D object.
	*
	* @param {Quaternion} q - The Quaternion
	*/
	setRotationFromQuaternion(q) {
		this.quaternion.copy(q);
	}
	/**
	* Rotates the 3D object along an axis in local space.
	*
	* @param {Vector3} axis - The (normalized) axis vector.
	* @param {number} angle - The angle in radians.
	* @return {Object3D} A reference to this instance.
	*/
	rotateOnAxis(axis, angle) {
		_q1.setFromAxisAngle(axis, angle);
		this.quaternion.multiply(_q1);
		return this;
	}
	/**
	* Rotates the 3D object along an axis in world space.
	*
	* @param {Vector3} axis - The (normalized) axis vector.
	* @param {number} angle - The angle in radians.
	* @return {Object3D} A reference to this instance.
	*/
	rotateOnWorldAxis(axis, angle) {
		_q1.setFromAxisAngle(axis, angle);
		this.quaternion.premultiply(_q1);
		return this;
	}
	/**
	* Rotates the 3D object around its X axis in local space.
	*
	* @param {number} angle - The angle in radians.
	* @return {Object3D} A reference to this instance.
	*/
	rotateX(angle) {
		return this.rotateOnAxis(_xAxis, angle);
	}
	/**
	* Rotates the 3D object around its Y axis in local space.
	*
	* @param {number} angle - The angle in radians.
	* @return {Object3D} A reference to this instance.
	*/
	rotateY(angle) {
		return this.rotateOnAxis(_yAxis, angle);
	}
	/**
	* Rotates the 3D object around its Z axis in local space.
	*
	* @param {number} angle - The angle in radians.
	* @return {Object3D} A reference to this instance.
	*/
	rotateZ(angle) {
		return this.rotateOnAxis(_zAxis, angle);
	}
	/**
	* Translate the 3D object by a distance along the given axis in local space.
	*
	* @param {Vector3} axis - The (normalized) axis vector.
	* @param {number} distance - The distance in world units.
	* @return {Object3D} A reference to this instance.
	*/
	translateOnAxis(axis, distance) {
		_v1$6.copy(axis).applyQuaternion(this.quaternion);
		this.position.add(_v1$6.multiplyScalar(distance));
		return this;
	}
	/**
	* Translate the 3D object by a distance along its X-axis in local space.
	*
	* @param {number} distance - The distance in world units.
	* @return {Object3D} A reference to this instance.
	*/
	translateX(distance) {
		return this.translateOnAxis(_xAxis, distance);
	}
	/**
	* Translate the 3D object by a distance along its Y-axis in local space.
	*
	* @param {number} distance - The distance in world units.
	* @return {Object3D} A reference to this instance.
	*/
	translateY(distance) {
		return this.translateOnAxis(_yAxis, distance);
	}
	/**
	* Translate the 3D object by a distance along its Z-axis in local space.
	*
	* @param {number} distance - The distance in world units.
	* @return {Object3D} A reference to this instance.
	*/
	translateZ(distance) {
		return this.translateOnAxis(_zAxis, distance);
	}
	/**
	* Converts the given vector from this 3D object's local space to world space.
	*
	* @param {Vector3} vector - The vector to convert.
	* @return {Vector3} The converted vector.
	*/
	localToWorld(vector) {
		this.updateWorldMatrix(true, false);
		return vector.applyMatrix4(this.matrixWorld);
	}
	/**
	* Converts the given vector from this 3D object's world space to local space.
	*
	* @param {Vector3} vector - The vector to convert.
	* @return {Vector3} The converted vector.
	*/
	worldToLocal(vector) {
		this.updateWorldMatrix(true, false);
		return vector.applyMatrix4(_m1$1.copy(this.matrixWorld).invert());
	}
	/**
	* Rotates the object to face a point in world space.
	*
	* This method does not support objects having non-uniformly-scaled parent(s).
	*
	* @param {number|Vector3} x - The x coordinate in world space. Alternatively, a vector representing a position in world space
	* @param {number} [y] - The y coordinate in world space.
	* @param {number} [z] - The z coordinate in world space.
	*/
	lookAt(x, y, z) {
		if (x.isVector3) _target.copy(x);
		else _target.set(x, y, z);
		const parent = this.parent;
		this.updateWorldMatrix(true, false);
		_position$4.setFromMatrixPosition(this.matrixWorld);
		if (this.isCamera || this.isLight) _m1$1.lookAt(_position$4, _target, this.up);
		else _m1$1.lookAt(_target, _position$4, this.up);
		this.quaternion.setFromRotationMatrix(_m1$1);
		if (parent) {
			_m1$1.extractRotation(parent.matrixWorld);
			_q1.setFromRotationMatrix(_m1$1);
			this.quaternion.premultiply(_q1.invert());
		}
	}
	/**
	* Adds the given 3D object as a child to this 3D object. An arbitrary number of
	* objects may be added. Any current parent on an object passed in here will be
	* removed, since an object can have at most one parent.
	*
	* @fires Object3D#added
	* @fires Object3D#childadded
	* @param {Object3D} object - The 3D object to add.
	* @return {Object3D} A reference to this instance.
	*/
	add(object) {
		if (arguments.length > 1) {
			for (let i = 0; i < arguments.length; i++) this.add(arguments[i]);
			return this;
		}
		if (object === this) {
			error("Object3D.add: object can't be added as a child of itself.", object);
			return this;
		}
		if (object && object.isObject3D) {
			object.removeFromParent();
			object.parent = this;
			this.children.push(object);
			object.dispatchEvent(_addedEvent);
			_childaddedEvent.child = object;
			this.dispatchEvent(_childaddedEvent);
			_childaddedEvent.child = null;
		} else error("Object3D.add: object not an instance of THREE.Object3D.", object);
		return this;
	}
	/**
	* Removes the given 3D object as child from this 3D object.
	* An arbitrary number of objects may be removed.
	*
	* @fires Object3D#removed
	* @fires Object3D#childremoved
	* @param {Object3D} object - The 3D object to remove.
	* @return {Object3D} A reference to this instance.
	*/
	remove(object) {
		if (arguments.length > 1) {
			for (let i = 0; i < arguments.length; i++) this.remove(arguments[i]);
			return this;
		}
		const index = this.children.indexOf(object);
		if (index !== -1) {
			object.parent = null;
			this.children.splice(index, 1);
			object.dispatchEvent(_removedEvent);
			_childremovedEvent.child = object;
			this.dispatchEvent(_childremovedEvent);
			_childremovedEvent.child = null;
		}
		return this;
	}
	/**
	* Removes this 3D object from its current parent.
	*
	* @fires Object3D#removed
	* @fires Object3D#childremoved
	* @return {Object3D} A reference to this instance.
	*/
	removeFromParent() {
		const parent = this.parent;
		if (parent !== null) parent.remove(this);
		return this;
	}
	/**
	* Removes all child objects.
	*
	* @fires Object3D#removed
	* @fires Object3D#childremoved
	* @return {Object3D} A reference to this instance.
	*/
	clear() {
		return this.remove(...this.children);
	}
	/**
	* Adds the given 3D object as a child of this 3D object, while maintaining the object's world
	* transform. This method does not support scene graphs having non-uniformly-scaled nodes(s).
	*
	* @fires Object3D#added
	* @fires Object3D#childadded
	* @param {Object3D} object - The 3D object to attach.
	* @return {Object3D} A reference to this instance.
	*/
	attach(object) {
		this.updateWorldMatrix(true, false);
		_m1$1.copy(this.matrixWorld).invert();
		if (object.parent !== null) {
			object.parent.updateWorldMatrix(true, false);
			_m1$1.multiply(object.parent.matrixWorld);
		}
		object.applyMatrix4(_m1$1);
		object.removeFromParent();
		object.parent = this;
		this.children.push(object);
		object.updateWorldMatrix(false, true);
		object.dispatchEvent(_addedEvent);
		_childaddedEvent.child = object;
		this.dispatchEvent(_childaddedEvent);
		_childaddedEvent.child = null;
		return this;
	}
	/**
	* Searches through the 3D object and its children, starting with the 3D object
	* itself, and returns the first with a matching ID.
	*
	* @param {number} id - The id.
	* @return {Object3D|undefined} The found 3D object. Returns `undefined` if no 3D object has been found.
	*/
	getObjectById(id) {
		return this.getObjectByProperty("id", id);
	}
	/**
	* Searches through the 3D object and its children, starting with the 3D object
	* itself, and returns the first with a matching name.
	*
	* @param {string} name - The name.
	* @return {Object3D|undefined} The found 3D object. Returns `undefined` if no 3D object has been found.
	*/
	getObjectByName(name) {
		return this.getObjectByProperty("name", name);
	}
	/**
	* Searches through the 3D object and its children, starting with the 3D object
	* itself, and returns the first with a matching property value.
	*
	* @param {string} name - The name of the property.
	* @param {any} value - The value.
	* @return {Object3D|undefined} The found 3D object. Returns `undefined` if no 3D object has been found.
	*/
	getObjectByProperty(name, value) {
		if (this[name] === value) return this;
		for (let i = 0, l = this.children.length; i < l; i++) {
			const object = this.children[i].getObjectByProperty(name, value);
			if (object !== void 0) return object;
		}
	}
	/**
	* Searches through the 3D object and its children, starting with the 3D object
	* itself, and returns all 3D objects with a matching property value.
	*
	* @param {string} name - The name of the property.
	* @param {any} value - The value.
	* @param {Array<Object3D>} result - The method stores the result in this array.
	* @return {Array<Object3D>} The found 3D objects.
	*/
	getObjectsByProperty(name, value, result = []) {
		if (this[name] === value) result.push(this);
		const children = this.children;
		for (let i = 0, l = children.length; i < l; i++) children[i].getObjectsByProperty(name, value, result);
		return result;
	}
	/**
	* Returns a vector representing the position of the 3D object in world space.
	*
	* @param {Vector3} target - The target vector the result is stored to.
	* @return {Vector3} The 3D object's position in world space.
	*/
	getWorldPosition(target) {
		this.updateWorldMatrix(true, false);
		return target.setFromMatrixPosition(this.matrixWorld);
	}
	/**
	* Returns a Quaternion representing the position of the 3D object in world space.
	*
	* @param {Quaternion} target - The target Quaternion the result is stored to.
	* @return {Quaternion} The 3D object's rotation in world space.
	*/
	getWorldQuaternion(target) {
		this.updateWorldMatrix(true, false);
		this.matrixWorld.decompose(_position$4, target, _scale$3);
		return target;
	}
	/**
	* Returns a vector representing the scale of the 3D object in world space.
	*
	* @param {Vector3} target - The target vector the result is stored to.
	* @return {Vector3} The 3D object's scale in world space.
	*/
	getWorldScale(target) {
		this.updateWorldMatrix(true, false);
		this.matrixWorld.decompose(_position$4, _quaternion$3, target);
		return target;
	}
	/**
	* Returns a vector representing the ("look") direction of the 3D object in world space.
	*
	* @param {Vector3} target - The target vector the result is stored to.
	* @return {Vector3} The 3D object's direction in world space.
	*/
	getWorldDirection(target) {
		this.updateWorldMatrix(true, false);
		const e = this.matrixWorld.elements;
		return target.set(e[8], e[9], e[10]).normalize();
	}
	/**
	* Abstract method to get intersections between a casted ray and this
	* 3D object. Renderable 3D objects such as {@link Mesh}, {@link Line} or {@link Points}
	* implement this method in order to use raycasting.
	*
	* @abstract
	* @param {Raycaster} raycaster - The raycaster.
	* @param {Array<Object>} intersects - An array holding the result of the method.
	*/
	raycast() {}
	/**
	* Returns `true` if this 3D object intersects the given frustum. Renderable 3D objects
	* such as {@link Mesh}, {@link Line} or {@link Points} override this method in order
	* to use frustum culling. The default implementation always returns `true`.
	*
	* @param {Frustum|FrustumArray} frustum - The frustum to test.
	* @return {boolean} Whether this 3D object intersects the given frustum or not.
	*/
	intersectsFrustum() {
		return true;
	}
	/**
	* Executes the callback on this 3D object and all descendants.
	*
	* Note: Modifying the scene graph inside the callback is discouraged.
	*
	* @param {Function} callback - A callback function that allows to process the current 3D object.
	*/
	traverse(callback) {
		callback(this);
		const children = this.children;
		for (let i = 0, l = children.length; i < l; i++) children[i].traverse(callback);
	}
	/**
	* Like {@link Object3D#traverse}, but the callback will only be executed for visible 3D objects.
	* Descendants of invisible 3D objects are not traversed.
	*
	* Note: Modifying the scene graph inside the callback is discouraged.
	*
	* @param {Function} callback - A callback function that allows to process the current 3D object.
	*/
	traverseVisible(callback) {
		if (this.visible === false) return;
		callback(this);
		const children = this.children;
		for (let i = 0, l = children.length; i < l; i++) children[i].traverseVisible(callback);
	}
	/**
	* Like {@link Object3D#traverse}, but the callback will only be executed for all ancestors.
	*
	* Note: Modifying the scene graph inside the callback is discouraged.
	*
	* @param {Function} callback - A callback function that allows to process the current 3D object.
	*/
	traverseAncestors(callback) {
		const parent = this.parent;
		if (parent !== null) {
			callback(parent);
			parent.traverseAncestors(callback);
		}
	}
	/**
	* Updates the transformation matrix in local space by computing it from the current
	* position, rotation and scale values.
	*/
	updateMatrix() {
		this.matrix.compose(this.position, this.quaternion, this.scale);
		const pivot = this.pivot;
		if (pivot !== null) {
			const px = pivot.x, py = pivot.y, pz = pivot.z;
			const te = this.matrix.elements;
			te[12] += px - te[0] * px - te[4] * py - te[8] * pz;
			te[13] += py - te[1] * px - te[5] * py - te[9] * pz;
			te[14] += pz - te[2] * px - te[6] * py - te[10] * pz;
		}
		this.matrixWorldNeedsUpdate = true;
	}
	/**
	* Updates the transformation matrix in world space of this 3D objects and its descendants.
	*
	* To ensure correct results, this method also recomputes the 3D object's transformation matrix in
	* local space. The computation of the local and world matrix can be controlled with the
	* {@link Object3D#matrixAutoUpdate} and {@link Object3D#matrixWorldAutoUpdate} flags which are both
	* `true` by default.  Set these flags to `false` if you need more control over the update matrix process.
	*
	* @param {boolean} [force=false] - When set to `true`, a recomputation of world matrices is forced even
	* when {@link Object3D#matrixWorldNeedsUpdate} is `false`.
	*/
	updateMatrixWorld(force) {
		if (this.matrixAutoUpdate) this.updateMatrix();
		if (this.matrixWorldNeedsUpdate || force) {
			if (this.matrixWorldAutoUpdate === true) {
				if (this.parent === null) this.matrixWorld.copy(this.matrix);
				else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
			}
			this.matrixWorldNeedsUpdate = false;
			force = true;
		}
		const children = this.children;
		for (let i = 0, l = children.length; i < l; i++) children[i].updateMatrixWorld(force);
	}
	/**
	* An alternative version of {@link Object3D#updateMatrixWorld} with more control over the
	* update of ancestor and descendant nodes.
	*
	* @param {boolean} [updateParents=false] Whether ancestor nodes should be updated or not.
	* @param {boolean} [updateChildren=false] Whether descendant nodes should be updated or not.
	* @param {boolean} [force=false] - When set to `true`, a recomputation of world matrices is forced even
	* when {@link Object3D#matrixWorldNeedsUpdate} is `false`.
	*/
	updateWorldMatrix(updateParents, updateChildren, force = false) {
		const parent = this.parent;
		if (updateParents === true && parent !== null) parent.updateWorldMatrix(true, false);
		if (this.matrixAutoUpdate) this.updateMatrix();
		if (this.matrixWorldNeedsUpdate || force) {
			if (this.matrixWorldAutoUpdate === true) {
				if (this.parent === null) this.matrixWorld.copy(this.matrix);
				else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
			}
			this.matrixWorldNeedsUpdate = false;
			force = true;
		}
		if (updateChildren === true) {
			const children = this.children;
			for (let i = 0, l = children.length; i < l; i++) children[i].updateWorldMatrix(false, true, force);
		}
	}
	/**
	* Serializes the 3D object into JSON.
	*
	* @param {?(Object|string)} meta - An optional value holding meta information about the serialization.
	* @return {Object} A JSON object representing the serialized 3D object.
	* @see {@link ObjectLoader#parse}
	*/
	toJSON(meta) {
		const isRootObject = meta === void 0 || typeof meta === "string";
		const output = {};
		if (isRootObject) {
			meta = {
				geometries: {},
				materials: {},
				textures: {},
				images: {},
				shapes: {},
				skeletons: {},
				animations: {},
				nodes: {}
			};
			output.metadata = {
				version: 4.7,
				type: "Object",
				generator: "Object3D.toJSON"
			};
		}
		const object = {};
		object.uuid = this.uuid;
		object.type = this.type;
		object.name = this.name;
		object.castShadow = this.castShadow;
		object.receiveShadow = this.receiveShadow;
		object.visible = this.visible;
		object.frustumCulled = this.frustumCulled;
		object.renderOrder = this.renderOrder;
		object.static = this.static;
		object.matrixAutoUpdate = this.matrixAutoUpdate;
		if (Object.keys(this.userData).length > 0) object.userData = this.userData;
		object.layers = this.layers.mask;
		object.matrix = this.matrix.toArray();
		object.up = this.up.toArray();
		if (this.pivot !== null) object.pivot = this.pivot.toArray();
		if (this.morphTargetDictionary !== void 0) object.morphTargetDictionary = Object.assign({}, this.morphTargetDictionary);
		if (this.morphTargetInfluences !== void 0) object.morphTargetInfluences = this.morphTargetInfluences.slice();
		if (this.isInstancedMesh) {
			object.type = "InstancedMesh";
			object.count = this.count;
			object.instanceMatrix = this.instanceMatrix.toJSON();
			if (this.instanceColor !== null) object.instanceColor = this.instanceColor.toJSON();
		}
		if (this.isBatchedMesh) {
			object.type = "BatchedMesh";
			object.perObjectFrustumCulled = this.perObjectFrustumCulled;
			object.sortObjects = this.sortObjects;
			object.drawRanges = this._drawRanges;
			object.reservedRanges = this._reservedRanges;
			object.geometryInfo = this._geometryInfo.map((info) => ({
				...info,
				boundingBox: info.boundingBox ? info.boundingBox.toJSON() : void 0,
				boundingSphere: info.boundingSphere ? info.boundingSphere.toJSON() : void 0
			}));
			object.instanceInfo = this._instanceInfo.map((info) => ({ ...info }));
			object.availableInstanceIds = this._availableInstanceIds.slice();
			object.availableGeometryIds = this._availableGeometryIds.slice();
			object.nextIndexStart = this._nextIndexStart;
			object.nextVertexStart = this._nextVertexStart;
			object.geometryCount = this._geometryCount;
			object.maxInstanceCount = this._maxInstanceCount;
			object.maxVertexCount = this._maxVertexCount;
			object.maxIndexCount = this._maxIndexCount;
			object.geometryInitialized = this._geometryInitialized;
			object.matricesTexture = this._matricesTexture.toJSON(meta);
			object.indirectTexture = this._indirectTexture.toJSON(meta);
			if (this._colorsTexture !== null) object.colorsTexture = this._colorsTexture.toJSON(meta);
			if (this.boundingSphere !== null) object.boundingSphere = this.boundingSphere.toJSON();
			if (this.boundingBox !== null) object.boundingBox = this.boundingBox.toJSON();
		}
		function serialize(library, element) {
			if (library[element.uuid] === void 0) library[element.uuid] = element.toJSON(meta);
			return element.uuid;
		}
		if (this.isScene) {
			if (this.background) {
				if (this.background.isColor) object.background = this.background.toJSON();
				else if (this.background.isTexture) object.background = this.background.toJSON(meta).uuid;
			}
			if (this.environment && this.environment.isTexture && this.environment.isRenderTargetTexture !== true) object.environment = this.environment.toJSON(meta).uuid;
		} else if (this.isMesh || this.isLine || this.isPoints) {
			object.geometry = serialize(meta.geometries, this.geometry);
			const parameters = this.geometry.parameters;
			if (parameters !== void 0 && parameters.shapes !== void 0) {
				const shapes = parameters.shapes;
				if (Array.isArray(shapes)) for (let i = 0, l = shapes.length; i < l; i++) {
					const shape = shapes[i];
					serialize(meta.shapes, shape);
				}
				else serialize(meta.shapes, shapes);
			}
		}
		if (this.isSkinnedMesh) {
			object.bindMode = this.bindMode;
			object.bindMatrix = this.bindMatrix.toArray();
			if (this.skeleton !== void 0) {
				serialize(meta.skeletons, this.skeleton);
				object.skeleton = this.skeleton.uuid;
			}
		}
		if (this.material !== void 0) {
			if (Array.isArray(this.material)) {
				const uuids = [];
				for (let i = 0, l = this.material.length; i < l; i++) uuids.push(serialize(meta.materials, this.material[i]));
				object.material = uuids;
			} else object.material = serialize(meta.materials, this.material);
		}
		if (this.children.length > 0) {
			object.children = [];
			for (let i = 0; i < this.children.length; i++) object.children.push(this.children[i].toJSON(meta).object);
		}
		if (this.animations.length > 0) {
			object.animations = [];
			for (let i = 0; i < this.animations.length; i++) {
				const animation = this.animations[i];
				object.animations.push(serialize(meta.animations, animation));
			}
		}
		if (isRootObject) {
			const geometries = extractFromCache(meta.geometries);
			const materials = extractFromCache(meta.materials);
			const textures = extractFromCache(meta.textures);
			const images = extractFromCache(meta.images);
			const shapes = extractFromCache(meta.shapes);
			const skeletons = extractFromCache(meta.skeletons);
			const animations = extractFromCache(meta.animations);
			const nodes = extractFromCache(meta.nodes);
			if (geometries.length > 0) output.geometries = geometries;
			if (materials.length > 0) output.materials = materials;
			if (textures.length > 0) output.textures = textures;
			if (images.length > 0) output.images = images;
			if (shapes.length > 0) output.shapes = shapes;
			if (skeletons.length > 0) output.skeletons = skeletons;
			if (animations.length > 0) output.animations = animations;
			if (nodes.length > 0) output.nodes = nodes;
		}
		output.object = object;
		return output;
		function extractFromCache(cache) {
			const values = [];
			for (const key in cache) {
				const data = cache[key];
				delete data.metadata;
				values.push(data);
			}
			return values;
		}
	}
	/**
	* Returns a new 3D object with copied values from this instance.
	*
	* @param {boolean} [recursive=true] - When set to `true`, descendants of the 3D object are also cloned.
	* @return {Object3D} A clone of this instance.
	*/
	clone(recursive) {
		return new this.constructor().copy(this, recursive);
	}
	/**
	* Copies the values of the given 3D object to this instance.
	*
	* @param {Object3D} source - The 3D object to copy.
	* @param {boolean} [recursive=true] - When set to `true`, descendants of the 3D object are cloned.
	* @return {Object3D} A reference to this instance.
	*/
	copy(source, recursive = true) {
		this.name = source.name;
		this.up.copy(source.up);
		this.position.copy(source.position);
		this.rotation.order = source.rotation.order;
		this.quaternion.copy(source.quaternion);
		this.scale.copy(source.scale);
		this.pivot = source.pivot !== null ? source.pivot.clone() : null;
		this.matrix.copy(source.matrix);
		this.matrixWorld.copy(source.matrixWorld);
		this.matrixAutoUpdate = source.matrixAutoUpdate;
		this.matrixWorldAutoUpdate = source.matrixWorldAutoUpdate;
		this.matrixWorldNeedsUpdate = source.matrixWorldNeedsUpdate;
		this.layers.mask = source.layers.mask;
		this.visible = source.visible;
		this.castShadow = source.castShadow;
		this.receiveShadow = source.receiveShadow;
		this.frustumCulled = source.frustumCulled;
		this.renderOrder = source.renderOrder;
		this.static = source.static;
		this.animations = source.animations.slice();
		this.userData = JSON.parse(JSON.stringify(source.userData));
		if (recursive === true) for (let i = 0; i < source.children.length; i++) {
			const child = source.children[i];
			this.add(child.clone());
		}
		return this;
	}
	/**
	* Frees the GPU-related resources allocated by this instance. Call this
	* method whenever this instance is no longer used in your app.
	*
	* Geometries, materials and textures are potentially shared with other
	* 3D objects and must be disposed of separately.
	*
	* @fires Object3D#dispose
	*/
	dispose() {
		/**
		* Fires when the 3D object has been disposed of.
		*
		* @event Object3D#dispose
		* @type {Object}
		*/
		this.dispatchEvent({ type: "dispose" });
	}
};
/**
* The default up direction for objects, also used as the default
* position for {@link DirectionalLight} and {@link HemisphereLight}.
*
* @static
* @type {Vector3}
* @default (0,1,0)
*/
Object3D.DEFAULT_UP = /*@__PURE__*/ new Vector3(0, 1, 0);
/**
* The default setting for {@link Object3D#matrixAutoUpdate} for
* newly created 3D objects.
*
* @static
* @type {boolean}
* @default true
*/
Object3D.DEFAULT_MATRIX_AUTO_UPDATE = true;
/**
* The default setting for {@link Object3D#matrixWorldAutoUpdate} for
* newly created 3D objects.
*
* @static
* @type {boolean}
* @default true
*/
Object3D.DEFAULT_MATRIX_WORLD_AUTO_UPDATE = true;
const _colorKeywords = {
	"aliceblue": 0xf0f8ff,
	"antiquewhite": 0xfaebd7,
	"aqua": 65535,
	"aquamarine": 8388564,
	"azure": 0xf0ffff,
	"beige": 0xf5f5dc,
	"bisque": 0xffe4c4,
	"black": 0,
	"blanchedalmond": 0xffebcd,
	"blue": 255,
	"blueviolet": 9055202,
	"brown": 0xa52a2a,
	"burlywood": 0xdeb887,
	"cadetblue": 6266528,
	"chartreuse": 8388352,
	"chocolate": 0xd2691e,
	"coral": 0xff7f50,
	"cornflowerblue": 6591981,
	"cornsilk": 0xfff8dc,
	"crimson": 0xdc143c,
	"cyan": 65535,
	"darkblue": 139,
	"darkcyan": 35723,
	"darkgoldenrod": 0xb8860b,
	"darkgray": 0xa9a9a9,
	"darkgreen": 25600,
	"darkgrey": 0xa9a9a9,
	"darkkhaki": 0xbdb76b,
	"darkmagenta": 9109643,
	"darkolivegreen": 5597999,
	"darkorange": 0xff8c00,
	"darkorchid": 0x9932cc,
	"darkred": 9109504,
	"darksalmon": 0xe9967a,
	"darkseagreen": 9419919,
	"darkslateblue": 4734347,
	"darkslategray": 3100495,
	"darkslategrey": 3100495,
	"darkturquoise": 52945,
	"darkviolet": 9699539,
	"deeppink": 0xff1493,
	"deepskyblue": 49151,
	"dimgray": 6908265,
	"dimgrey": 6908265,
	"dodgerblue": 2003199,
	"firebrick": 0xb22222,
	"floralwhite": 0xfffaf0,
	"forestgreen": 2263842,
	"fuchsia": 0xff00ff,
	"gainsboro": 0xdcdcdc,
	"ghostwhite": 0xf8f8ff,
	"gold": 0xffd700,
	"goldenrod": 0xdaa520,
	"gray": 8421504,
	"green": 32768,
	"greenyellow": 0xadff2f,
	"grey": 8421504,
	"honeydew": 0xf0fff0,
	"hotpink": 0xff69b4,
	"indianred": 0xcd5c5c,
	"indigo": 4915330,
	"ivory": 0xfffff0,
	"khaki": 0xf0e68c,
	"lavender": 0xe6e6fa,
	"lavenderblush": 0xfff0f5,
	"lawngreen": 8190976,
	"lemonchiffon": 0xfffacd,
	"lightblue": 0xadd8e6,
	"lightcoral": 0xf08080,
	"lightcyan": 0xe0ffff,
	"lightgoldenrodyellow": 0xfafad2,
	"lightgray": 0xd3d3d3,
	"lightgreen": 9498256,
	"lightgrey": 0xd3d3d3,
	"lightpink": 0xffb6c1,
	"lightsalmon": 0xffa07a,
	"lightseagreen": 2142890,
	"lightskyblue": 8900346,
	"lightslategray": 7833753,
	"lightslategrey": 7833753,
	"lightsteelblue": 0xb0c4de,
	"lightyellow": 0xffffe0,
	"lime": 65280,
	"limegreen": 3329330,
	"linen": 0xfaf0e6,
	"magenta": 0xff00ff,
	"maroon": 8388608,
	"mediumaquamarine": 6737322,
	"mediumblue": 205,
	"mediumorchid": 0xba55d3,
	"mediumpurple": 9662683,
	"mediumseagreen": 3978097,
	"mediumslateblue": 8087790,
	"mediumspringgreen": 64154,
	"mediumturquoise": 4772300,
	"mediumvioletred": 0xc71585,
	"midnightblue": 1644912,
	"mintcream": 0xf5fffa,
	"mistyrose": 0xffe4e1,
	"moccasin": 0xffe4b5,
	"navajowhite": 0xffdead,
	"navy": 128,
	"oldlace": 0xfdf5e6,
	"olive": 8421376,
	"olivedrab": 7048739,
	"orange": 0xffa500,
	"orangered": 0xff4500,
	"orchid": 0xda70d6,
	"palegoldenrod": 0xeee8aa,
	"palegreen": 0x98fb98,
	"paleturquoise": 0xafeeee,
	"palevioletred": 0xdb7093,
	"papayawhip": 0xffefd5,
	"peachpuff": 0xffdab9,
	"peru": 0xcd853f,
	"pink": 0xffc0cb,
	"plum": 0xdda0dd,
	"powderblue": 0xb0e0e6,
	"purple": 8388736,
	"rebeccapurple": 6697881,
	"red": 0xff0000,
	"rosybrown": 0xbc8f8f,
	"royalblue": 4286945,
	"saddlebrown": 9127187,
	"salmon": 0xfa8072,
	"sandybrown": 0xf4a460,
	"seagreen": 3050327,
	"seashell": 0xfff5ee,
	"sienna": 0xa0522d,
	"silver": 0xc0c0c0,
	"skyblue": 8900331,
	"slateblue": 6970061,
	"slategray": 7372944,
	"slategrey": 7372944,
	"snow": 0xfffafa,
	"springgreen": 65407,
	"steelblue": 4620980,
	"tan": 0xd2b48c,
	"teal": 32896,
	"thistle": 0xd8bfd8,
	"tomato": 0xff6347,
	"turquoise": 4251856,
	"violet": 0xee82ee,
	"wheat": 0xf5deb3,
	"white": 0xffffff,
	"whitesmoke": 0xf5f5f5,
	"yellow": 0xffff00,
	"yellowgreen": 0x9acd32
};
const _hslA = {
	h: 0,
	s: 0,
	l: 0
};
const _hslB = {
	h: 0,
	s: 0,
	l: 0
};
function hue2rgb(p, q, t) {
	if (t < 0) t += 1;
	if (t > 1) t -= 1;
	if (t < 1 / 6) return p + (q - p) * 6 * t;
	if (t < .5) return q;
	if (t < 2 / 3) return p + (q - p) * 6 * (2 / 3 - t);
	return p;
}
/**
* A Color instance is represented by RGB components in the linear <i>working
* color space</i>, which defaults to `LinearSRGBColorSpace`. Inputs
* conventionally using `SRGBColorSpace` (such as hexadecimals and CSS
* strings) are converted to the working color space automatically.
*
* ```js
* // converted automatically from SRGBColorSpace to LinearSRGBColorSpace
* const color = new THREE.Color().setHex( 0x112233 );
* ```
* Source color spaces may be specified explicitly, to ensure correct conversions.
* ```js
* // assumed already LinearSRGBColorSpace; no conversion
* const color = new THREE.Color().setRGB( 0.5, 0.5, 0.5 );
*
* // converted explicitly from SRGBColorSpace to LinearSRGBColorSpace
* const color = new THREE.Color().setRGB( 0.5, 0.5, 0.5, SRGBColorSpace );
* ```
* If THREE.ColorManagement is disabled, no conversions occur. For details,
* see <i>Color management</i>. Iterating through a Color instance will yield
* its components (r, g, b) in the corresponding order. A Color can be initialised
* in any of the following ways:
* ```js
* //empty constructor - will default white
* const color1 = new THREE.Color();
*
* //Hexadecimal color (recommended)
* const color2 = new THREE.Color( 0xff0000 );
*
* //RGB string
* const color3 = new THREE.Color("rgb(255, 0, 0)");
* const color4 = new THREE.Color("rgb(100%, 0%, 0%)");
*
* //X11 color name - all 140 color names are supported.
* //Note the lack of CamelCase in the name
* const color5 = new THREE.Color( 'skyblue' );
* //HSL string
* const color6 = new THREE.Color("hsl(0, 100%, 50%)");
*
* //Separate RGB values between 0 and 1
* const color7 = new THREE.Color( 1, 0, 0 );
* ```
*/
var Color = class {
	/**
	* Constructs a new color.
	*
	* Note that standard method of specifying color in three.js is with a hexadecimal triplet,
	* and that method is used throughout the rest of the documentation.
	*
	* @param {(number|string|Color)} [r] - The red component of the color. If `g` and `b` are
	* not provided, it can be hexadecimal triplet, a CSS-style string or another `Color` instance.
	* @param {number} [g] - The green component.
	* @param {number} [b] - The blue component.
	*/
	constructor(r, g, b) {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isColor = true;
		/**
		* The red component.
		*
		* @type {number}
		* @default 1
		*/
		this.r = 1;
		/**
		* The green component.
		*
		* @type {number}
		* @default 1
		*/
		this.g = 1;
		/**
		* The blue component.
		*
		* @type {number}
		* @default 1
		*/
		this.b = 1;
		return this.set(r, g, b);
	}
	/**
	* Sets the colors's components from the given values.
	*
	* @param {(number|string|Color)} [r] - The red component of the color. If `g` and `b` are
	* not provided, it can be hexadecimal triplet, a CSS-style string or another `Color` instance.
	* @param {number} [g] - The green component.
	* @param {number} [b] - The blue component.
	* @return {Color} A reference to this color.
	*/
	set(r, g, b) {
		if (g === void 0 && b === void 0) {
			const value = r;
			if (value && value.isColor) this.copy(value);
			else if (typeof value === "number") this.setHex(value);
			else if (typeof value === "string") this.setStyle(value);
		} else this.setRGB(r, g, b);
		return this;
	}
	/**
	* Sets the colors's components to the given scalar value.
	*
	* @param {number} scalar - The scalar value.
	* @return {Color} A reference to this color.
	*/
	setScalar(scalar) {
		this.r = scalar;
		this.g = scalar;
		this.b = scalar;
		return this;
	}
	/**
	* Sets this color from a hexadecimal value.
	*
	* @param {number} hex - The hexadecimal value.
	* @param {string} [colorSpace=SRGBColorSpace] - The color space.
	* @return {Color} A reference to this color.
	*/
	setHex(hex, colorSpace = SRGBColorSpace) {
		hex = Math.floor(hex);
		this.r = (hex >> 16 & 255) / 255;
		this.g = (hex >> 8 & 255) / 255;
		this.b = (hex & 255) / 255;
		ColorManagement.colorSpaceToWorking(this, colorSpace);
		return this;
	}
	/**
	* Sets this color from RGB values.
	*
	* @param {number} r - Red channel value between `0.0` and `1.0`.
	* @param {number} g - Green channel value between `0.0` and `1.0`.
	* @param {number} b - Blue channel value between `0.0` and `1.0`.
	* @param {string} [colorSpace=ColorManagement.workingColorSpace] - The color space.
	* @return {Color} A reference to this color.
	*/
	setRGB(r, g, b, colorSpace = ColorManagement.workingColorSpace) {
		this.r = r;
		this.g = g;
		this.b = b;
		ColorManagement.colorSpaceToWorking(this, colorSpace);
		return this;
	}
	/**
	* Sets this color from RGB values.
	*
	* @param {number} h - Hue value between `0.0` and `1.0`.
	* @param {number} s - Saturation value between `0.0` and `1.0`.
	* @param {number} l - Lightness value between `0.0` and `1.0`.
	* @param {string} [colorSpace=ColorManagement.workingColorSpace] - The color space.
	* @return {Color} A reference to this color.
	*/
	setHSL(h, s, l, colorSpace = ColorManagement.workingColorSpace) {
		h = euclideanModulo(h, 1);
		s = clamp(s, 0, 1);
		l = clamp(l, 0, 1);
		if (s === 0) this.r = this.g = this.b = l;
		else {
			const p = l <= .5 ? l * (1 + s) : l + s - l * s;
			const q = 2 * l - p;
			this.r = hue2rgb(q, p, h + 1 / 3);
			this.g = hue2rgb(q, p, h);
			this.b = hue2rgb(q, p, h - 1 / 3);
		}
		ColorManagement.colorSpaceToWorking(this, colorSpace);
		return this;
	}
	/**
	* Sets this color from a CSS-style string. For example, `rgb(250, 0,0)`,
	* `rgb(100%, 0%, 0%)`, `hsl(0, 100%, 50%)`, `#ff0000`, `#f00`, or `red` ( or
	* any [X11 color name](https://en.wikipedia.org/wiki/X11_color_names#Color_name_chart) -
	* all 140 color names are supported).
	*
	* @param {string} style - Color as a CSS-style string.
	* @param {string} [colorSpace=SRGBColorSpace] - The color space.
	* @return {Color} A reference to this color.
	*/
	setStyle(style, colorSpace = SRGBColorSpace) {
		function handleAlpha(string) {
			if (string === void 0) return;
			if (parseFloat(string) < 1) warn("Color: Alpha component of " + style + " will be ignored.");
		}
		let m;
		if (m = /^(\w+)\(([^\)]*)\)/.exec(style)) {
			let color;
			const name = m[1];
			const components = m[2];
			switch (name) {
				case "rgb":
				case "rgba":
					if (color = /^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(components)) {
						handleAlpha(color[4]);
						return this.setRGB(Math.min(255, parseInt(color[1], 10)) / 255, Math.min(255, parseInt(color[2], 10)) / 255, Math.min(255, parseInt(color[3], 10)) / 255, colorSpace);
					}
					if (color = /^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(components)) {
						handleAlpha(color[4]);
						return this.setRGB(Math.min(100, parseFloat(color[1])) / 100, Math.min(100, parseFloat(color[2])) / 100, Math.min(100, parseFloat(color[3])) / 100, colorSpace);
					}
					break;
				case "hsl":
				case "hsla":
					if (color = /^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(components)) {
						handleAlpha(color[4]);
						return this.setHSL(parseFloat(color[1]) / 360, parseFloat(color[2]) / 100, parseFloat(color[3]) / 100, colorSpace);
					}
					break;
				default: warn("Color: Unknown color model " + style);
			}
		} else if (m = /^\#([A-Fa-f\d]+)$/.exec(style)) {
			const hex = m[1];
			const size = hex.length;
			if (size === 3) return this.setRGB(parseInt(hex.charAt(0), 16) / 15, parseInt(hex.charAt(1), 16) / 15, parseInt(hex.charAt(2), 16) / 15, colorSpace);
			else if (size === 6) return this.setHex(parseInt(hex, 16), colorSpace);
			else warn("Color: Invalid hex color " + style);
		} else if (style && style.length > 0) return this.setColorName(style, colorSpace);
		return this;
	}
	/**
	* Sets this color from a color name. Faster than {@link Color#setStyle} if
	* you don't need the other CSS-style formats.
	*
	* For convenience, the list of names is exposed in `Color.NAMES` as a hash.
	* ```js
	* Color.NAMES.aliceblue // returns 0xF0F8FF
	* ```
	*
	* @param {string} style - The color name.
	* @param {string} [colorSpace=SRGBColorSpace] - The color space.
	* @return {Color} A reference to this color.
	*/
	setColorName(style, colorSpace = SRGBColorSpace) {
		const hex = _colorKeywords[style.toLowerCase()];
		if (hex !== void 0) this.setHex(hex, colorSpace);
		else warn("Color: Unknown color " + style);
		return this;
	}
	/**
	* Returns a new color with copied values from this instance.
	*
	* @return {Color} A clone of this instance.
	*/
	clone() {
		return new this.constructor(this.r, this.g, this.b);
	}
	/**
	* Copies the values of the given color to this instance.
	*
	* @param {Color} color - The color to copy.
	* @return {Color} A reference to this color.
	*/
	copy(color) {
		this.r = color.r;
		this.g = color.g;
		this.b = color.b;
		return this;
	}
	/**
	* Copies the given color into this color, and then converts this color from
	* `SRGBColorSpace` to `LinearSRGBColorSpace`.
	*
	* @param {Color} color - The color to copy/convert.
	* @return {Color} A reference to this color.
	*/
	copySRGBToLinear(color) {
		this.r = SRGBToLinear(color.r);
		this.g = SRGBToLinear(color.g);
		this.b = SRGBToLinear(color.b);
		return this;
	}
	/**
	* Copies the given color into this color, and then converts this color from
	* `LinearSRGBColorSpace` to `SRGBColorSpace`.
	*
	* @param {Color} color - The color to copy/convert.
	* @return {Color} A reference to this color.
	*/
	copyLinearToSRGB(color) {
		this.r = LinearToSRGB(color.r);
		this.g = LinearToSRGB(color.g);
		this.b = LinearToSRGB(color.b);
		return this;
	}
	/**
	* Converts this color from `SRGBColorSpace` to `LinearSRGBColorSpace`.
	*
	* @return {Color} A reference to this color.
	*/
	convertSRGBToLinear() {
		this.copySRGBToLinear(this);
		return this;
	}
	/**
	* Converts this color from `LinearSRGBColorSpace` to `SRGBColorSpace`.
	*
	* @return {Color} A reference to this color.
	*/
	convertLinearToSRGB() {
		this.copyLinearToSRGB(this);
		return this;
	}
	/**
	* Returns the hexadecimal value of this color.
	*
	* @param {string} [colorSpace=SRGBColorSpace] - The color space.
	* @return {number} The hexadecimal value.
	*/
	getHex(colorSpace = SRGBColorSpace) {
		ColorManagement.workingToColorSpace(_color.copy(this), colorSpace);
		return Math.round(clamp(_color.r * 255, 0, 255)) * 65536 + Math.round(clamp(_color.g * 255, 0, 255)) * 256 + Math.round(clamp(_color.b * 255, 0, 255));
	}
	/**
	* Returns the hexadecimal value of this color as a string (for example, 'FFFFFF').
	*
	* @param {string} [colorSpace=SRGBColorSpace] - The color space.
	* @return {string} The hexadecimal value as a string.
	*/
	getHexString(colorSpace = SRGBColorSpace) {
		return ("000000" + this.getHex(colorSpace).toString(16)).slice(-6);
	}
	/**
	* Converts the colors RGB values into the HSL format and stores them into the
	* given target object.
	*
	* @param {{h:number,s:number,l:number}} target - The target object that is used to store the method's result.
	* @param {string} [colorSpace=ColorManagement.workingColorSpace] - The color space.
	* @return {{h:number,s:number,l:number}} The HSL representation of this color.
	*/
	getHSL(target, colorSpace = ColorManagement.workingColorSpace) {
		ColorManagement.workingToColorSpace(_color.copy(this), colorSpace);
		const r = _color.r, g = _color.g, b = _color.b;
		const max = Math.max(r, g, b);
		const min = Math.min(r, g, b);
		let hue, saturation;
		const lightness = (min + max) / 2;
		if (min === max) {
			hue = 0;
			saturation = 0;
		} else {
			const delta = max - min;
			saturation = lightness <= .5 ? delta / (max + min) : delta / (2 - max - min);
			switch (max) {
				case r:
					hue = (g - b) / delta + (g < b ? 6 : 0);
					break;
				case g:
					hue = (b - r) / delta + 2;
					break;
				case b: hue = (r - g) / delta + 4;
			}
			hue /= 6;
		}
		target.h = hue;
		target.s = saturation;
		target.l = lightness;
		return target;
	}
	/**
	* Returns the RGB values of this color and stores them into the given target object.
	*
	* @param {Color} target - The target color that is used to store the method's result.
	* @param {string} [colorSpace=ColorManagement.workingColorSpace] - The color space.
	* @return {Color} The RGB representation of this color.
	*/
	getRGB(target, colorSpace = ColorManagement.workingColorSpace) {
		ColorManagement.workingToColorSpace(_color.copy(this), colorSpace);
		target.r = _color.r;
		target.g = _color.g;
		target.b = _color.b;
		return target;
	}
	/**
	* Returns the value of this color as a CSS style string. Example: `rgb(255,0,0)`.
	*
	* @param {string} [colorSpace=SRGBColorSpace] - The color space.
	* @return {string} The CSS representation of this color.
	*/
	getStyle(colorSpace = SRGBColorSpace) {
		ColorManagement.workingToColorSpace(_color.copy(this), colorSpace);
		const r = _color.r, g = _color.g, b = _color.b;
		if (colorSpace !== "srgb") return `color(${colorSpace} ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)})`;
		return `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
	}
	/**
	* Adds the given HSL values to this color's values.
	* Internally, this converts the color's RGB values to HSL, adds HSL
	* and then converts the color back to RGB.
	*
	* @param {number} h - Hue value between `0.0` and `1.0`.
	* @param {number} s - Saturation value between `0.0` and `1.0`.
	* @param {number} l - Lightness value between `0.0` and `1.0`.
	* @return {Color} A reference to this color.
	*/
	offsetHSL(h, s, l) {
		this.getHSL(_hslA);
		return this.setHSL(_hslA.h + h, _hslA.s + s, _hslA.l + l);
	}
	/**
	* Adds the RGB values of the given color to the RGB values of this color.
	*
	* @param {Color} color - The color to add.
	* @return {Color} A reference to this color.
	*/
	add(color) {
		this.r += color.r;
		this.g += color.g;
		this.b += color.b;
		return this;
	}
	/**
	* Adds the RGB values of the given colors and stores the result in this instance.
	*
	* @param {Color} color1 - The first color.
	* @param {Color} color2 - The second color.
	* @return {Color} A reference to this color.
	*/
	addColors(color1, color2) {
		this.r = color1.r + color2.r;
		this.g = color1.g + color2.g;
		this.b = color1.b + color2.b;
		return this;
	}
	/**
	* Adds the given scalar value to the RGB values of this color.
	*
	* @param {number} s - The scalar to add.
	* @return {Color} A reference to this color.
	*/
	addScalar(s) {
		this.r += s;
		this.g += s;
		this.b += s;
		return this;
	}
	/**
	* Subtracts the RGB values of the given color from the RGB values of this color.
	*
	* @param {Color} color - The color to subtract.
	* @return {Color} A reference to this color.
	*/
	sub(color) {
		this.r = Math.max(0, this.r - color.r);
		this.g = Math.max(0, this.g - color.g);
		this.b = Math.max(0, this.b - color.b);
		return this;
	}
	/**
	* Multiplies the RGB values of the given color with the RGB values of this color.
	*
	* @param {Color} color - The color to multiply.
	* @return {Color} A reference to this color.
	*/
	multiply(color) {
		this.r *= color.r;
		this.g *= color.g;
		this.b *= color.b;
		return this;
	}
	/**
	* Multiplies the given scalar value with the RGB values of this color.
	*
	* @param {number} s - The scalar to multiply.
	* @return {Color} A reference to this color.
	*/
	multiplyScalar(s) {
		this.r *= s;
		this.g *= s;
		this.b *= s;
		return this;
	}
	/**
	* Linearly interpolates this color's RGB values toward the RGB values of the
	* given color. The alpha argument can be thought of as the ratio between
	* the two colors, where `0.0` is this color and `1.0` is the first argument.
	*
	* @param {Color} color - The color to converge on.
	* @param {number} alpha - The interpolation factor in the closed interval `[0,1]`.
	* @return {Color} A reference to this color.
	*/
	lerp(color, alpha) {
		this.r += (color.r - this.r) * alpha;
		this.g += (color.g - this.g) * alpha;
		this.b += (color.b - this.b) * alpha;
		return this;
	}
	/**
	* Linearly interpolates between the given colors and stores the result in this instance.
	* The alpha argument can be thought of as the ratio between the two colors, where `0.0`
	* is the first and `1.0` is the second color.
	*
	* @param {Color} color1 - The first color.
	* @param {Color} color2 - The second color.
	* @param {number} alpha - The interpolation factor in the closed interval `[0,1]`.
	* @return {Color} A reference to this color.
	*/
	lerpColors(color1, color2, alpha) {
		this.r = color1.r + (color2.r - color1.r) * alpha;
		this.g = color1.g + (color2.g - color1.g) * alpha;
		this.b = color1.b + (color2.b - color1.b) * alpha;
		return this;
	}
	/**
	* Linearly interpolates this color's HSL values toward the HSL values of the
	* given color. It differs from {@link Color#lerp} by not interpolating straight
	* from one color to the other, but instead going through all the hues in between
	* those two colors. The alpha argument can be thought of as the ratio between
	* the two colors, where 0.0 is this color and 1.0 is the first argument.
	*
	* @param {Color} color - The color to converge on.
	* @param {number} alpha - The interpolation factor in the closed interval `[0,1]`.
	* @return {Color} A reference to this color.
	*/
	lerpHSL(color, alpha) {
		this.getHSL(_hslA);
		color.getHSL(_hslB);
		const h = lerp(_hslA.h, _hslB.h, alpha);
		const s = lerp(_hslA.s, _hslB.s, alpha);
		const l = lerp(_hslA.l, _hslB.l, alpha);
		this.setHSL(h, s, l);
		return this;
	}
	/**
	* Sets the color's RGB components from the given 3D vector.
	*
	* @param {Vector3} v - The vector to set.
	* @return {Color} A reference to this color.
	*/
	setFromVector3(v) {
		this.r = v.x;
		this.g = v.y;
		this.b = v.z;
		return this;
	}
	/**
	* Transforms this color with the given 3x3 matrix.
	*
	* @param {Matrix3} m - The matrix.
	* @return {Color} A reference to this color.
	*/
	applyMatrix3(m) {
		const r = this.r, g = this.g, b = this.b;
		const e = m.elements;
		this.r = e[0] * r + e[3] * g + e[6] * b;
		this.g = e[1] * r + e[4] * g + e[7] * b;
		this.b = e[2] * r + e[5] * g + e[8] * b;
		return this;
	}
	/**
	* Returns `true` if this color is equal with the given one.
	*
	* @param {Color} c - The color to test for equality.
	* @return {boolean} Whether this bounding color is equal with the given one.
	*/
	equals(c) {
		return c.r === this.r && c.g === this.g && c.b === this.b;
	}
	/**
	* Sets this color's RGB components from the given array.
	*
	* @param {Array<number>} array - An array holding the RGB values.
	* @param {number} [offset=0] - The offset into the array.
	* @return {Color} A reference to this color.
	*/
	fromArray(array, offset = 0) {
		this.r = array[offset];
		this.g = array[offset + 1];
		this.b = array[offset + 2];
		return this;
	}
	/**
	* Writes the RGB components of this color to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number>} [array=[]] - The target array holding the color components.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number>} The color components.
	*/
	toArray(array = [], offset = 0) {
		array[offset] = this.r;
		array[offset + 1] = this.g;
		array[offset + 2] = this.b;
		return array;
	}
	/**
	* Sets the components of this color from the given buffer attribute.
	*
	* @param {BufferAttribute} attribute - The buffer attribute holding color data.
	* @param {number} index - The index into the attribute.
	* @return {Color} A reference to this color.
	*/
	fromBufferAttribute(attribute, index) {
		this.r = attribute.getX(index);
		this.g = attribute.getY(index);
		this.b = attribute.getZ(index);
		return this;
	}
	/**
	* This methods defines the serialization result of this class. Returns the color
	* as a hexadecimal value.
	*
	* @return {number} The hexadecimal value.
	*/
	toJSON() {
		return this.getHex();
	}
	*[Symbol.iterator]() {
		yield this.r;
		yield this.g;
		yield this.b;
	}
};
const _color = /*@__PURE__*/ new Color();
/**
* A dictionary with X11 color names.
*
* Note that multiple words such as Dark Orange become the string 'darkorange'.
*
* @static
* @type {Object}
*/
Color.NAMES = _colorKeywords;
/**
* An abstract base class for creating an analytic curve object that contains methods
* for interpolation.
*
* @abstract
*/
var Curve = class {
	/**
	* Constructs a new curve.
	*/
	constructor() {
		/**
		* The type property is used for detecting the object type
		* in context of serialization/deserialization.
		*
		* @type {string}
		* @readonly
		*/
		this.type = "Curve";
		/**
		* This value determines the amount of divisions when calculating the
		* cumulative segment lengths of a curve via {@link Curve#getLengths}. To ensure
		* precision when using methods like {@link Curve#getSpacedPoints}, it is
		* recommended to increase the value of this property if the curve is very large.
		*
		* @type {number}
		* @default 200
		*/
		this.arcLengthDivisions = 200;
		/**
		* Must be set to `true` if the curve parameters have changed.
		*
		* @type {boolean}
		* @default false
		*/
		this.needsUpdate = false;
		/**
		* An internal cache that holds precomputed curve length values.
		*
		* @private
		* @type {?Array<number>}
		* @default null
		*/
		this.cacheArcLengths = null;
	}
	/**
	* This method returns a vector in 2D or 3D space (depending on the curve definition)
	* for the given interpolation factor.
	*
	* @abstract
	* @param {number} t - A interpolation factor representing a position on the curve. Must be in the range `[0,1]`.
	* @param {(Vector2|Vector3)} [optionalTarget] - The optional target vector the result is written to.
	* @return {(Vector2|Vector3)} The position on the curve. It can be a 2D or 3D vector depending on the curve definition.
	*/
	getPoint() {
		warn("Curve: .getPoint() not implemented.");
	}
	/**
	* This method returns a vector in 2D or 3D space (depending on the curve definition)
	* for the given interpolation factor. Unlike {@link Curve#getPoint}, this method honors the length
	* of the curve which equidistant samples.
	*
	* @param {number} u - A interpolation factor representing a position on the curve. Must be in the range `[0,1]`.
	* @param {(Vector2|Vector3)} [optionalTarget] - The optional target vector the result is written to.
	* @return {(Vector2|Vector3)} The position on the curve. It can be a 2D or 3D vector depending on the curve definition.
	*/
	getPointAt(u, optionalTarget) {
		const t = this.getUtoTmapping(u);
		return this.getPoint(t, optionalTarget);
	}
	/**
	* This method samples the curve via {@link Curve#getPoint} and returns an array of points representing
	* the curve shape.
	*
	* @param {number} [divisions=5] - The number of divisions.
	* @return {Array<(Vector2|Vector3)>} An array holding the sampled curve values. The number of points is `divisions + 1`.
	*/
	getPoints(divisions = 5) {
		const points = [];
		for (let d = 0; d <= divisions; d++) points.push(this.getPoint(d / divisions));
		return points;
	}
	/**
	* This method samples the curve via {@link Curve#getPointAt} and returns an array of points representing
	* the curve shape. Unlike {@link Curve#getPoints}, this method returns equi-spaced points across the entire
	* curve.
	*
	* @param {number} [divisions=5] - The number of divisions.
	* @return {Array<(Vector2|Vector3)>} An array holding the sampled curve values. The number of points is `divisions + 1`.
	*/
	getSpacedPoints(divisions = 5) {
		const points = [];
		for (let d = 0; d <= divisions; d++) points.push(this.getPointAt(d / divisions));
		return points;
	}
	/**
	* Returns the total arc length of the curve.
	*
	* @return {number} The length of the curve.
	*/
	getLength() {
		const lengths = this.getLengths();
		return lengths[lengths.length - 1];
	}
	/**
	* Returns an array of cumulative segment lengths of the curve.
	*
	* @param {number} [divisions=this.arcLengthDivisions] - The number of divisions.
	* @return {Array<number>} An array holding the cumulative segment lengths.
	*/
	getLengths(divisions = this.arcLengthDivisions) {
		if (this.cacheArcLengths && this.cacheArcLengths.length === divisions + 1 && !this.needsUpdate) return this.cacheArcLengths;
		this.needsUpdate = false;
		const cache = [];
		let current, last = this.getPoint(0);
		let sum = 0;
		cache.push(0);
		for (let p = 1; p <= divisions; p++) {
			current = this.getPoint(p / divisions);
			sum += current.distanceTo(last);
			cache.push(sum);
			last = current;
		}
		this.cacheArcLengths = cache;
		return cache;
	}
	/**
	* Update the cumulative segment distance cache. The method must be called
	* every time curve parameters are changed. If an updated curve is part of a
	* composed curve like {@link CurvePath}, this method must be called on the
	* composed curve, too.
	*/
	updateArcLengths() {
		this.needsUpdate = true;
		this.getLengths();
	}
	/**
	* Given an interpolation factor in the range `[0,1]`, this method returns an updated
	* interpolation factor in the same range that can be ued to sample equidistant points
	* from a curve.
	*
	* @param {number} u - The interpolation factor.
	* @param {?number} distance - An optional distance on the curve.
	* @return {number} The updated interpolation factor.
	*/
	getUtoTmapping(u, distance = null) {
		const arcLengths = this.getLengths();
		let i = 0;
		const il = arcLengths.length;
		let targetArcLength;
		if (distance) targetArcLength = distance;
		else targetArcLength = u * arcLengths[il - 1];
		let low = 0, high = il - 1, comparison;
		while (low <= high) {
			i = Math.floor(low + (high - low) / 2);
			comparison = arcLengths[i] - targetArcLength;
			if (comparison < 0) low = i + 1;
			else if (comparison > 0) high = i - 1;
			else {
				high = i;
				break;
			}
		}
		i = high;
		if (arcLengths[i] === targetArcLength) return i / (il - 1);
		const lengthBefore = arcLengths[i];
		const segmentLength = arcLengths[i + 1] - lengthBefore;
		const segmentFraction = (targetArcLength - lengthBefore) / segmentLength;
		return (i + segmentFraction) / (il - 1);
	}
	/**
	* Returns a unit vector tangent for the given interpolation factor.
	* If the derived curve does not implement its tangent derivation,
	* two points a small delta apart will be used to find its gradient
	* which seems to give a reasonable approximation.
	*
	* @param {number} t - The interpolation factor.
	* @param {(Vector2|Vector3)} [optionalTarget] - The optional target vector the result is written to.
	* @return {(Vector2|Vector3)} The tangent vector.
	*/
	getTangent(t, optionalTarget) {
		const delta = 1e-4;
		let t1 = t - delta;
		let t2 = t + delta;
		if (t1 < 0) t1 = 0;
		if (t2 > 1) t2 = 1;
		const pt1 = this.getPoint(t1);
		const pt2 = this.getPoint(t2);
		const tangent = optionalTarget || (pt1.isVector2 ? new Vector2() : new Vector3());
		tangent.copy(pt2).sub(pt1).normalize();
		return tangent;
	}
	/**
	* Same as {@link Curve#getTangent} but with equidistant samples.
	*
	* @param {number} u - The interpolation factor.
	* @param {(Vector2|Vector3)} [optionalTarget] - The optional target vector the result is written to.
	* @return {(Vector2|Vector3)} The tangent vector.
	* @see {@link Curve#getPointAt}
	*/
	getTangentAt(u, optionalTarget) {
		const t = this.getUtoTmapping(u);
		return this.getTangent(t, optionalTarget);
	}
	/**
	* Generates the Frenet Frames. Requires a curve definition in 3D space. Used
	* in geometries like {@link TubeGeometry} or {@link ExtrudeGeometry}.
	*
	* @param {number} segments - The number of segments.
	* @param {boolean} [closed=false] - Whether the curve is closed or not.
	* @return {{tangents: Array<Vector3>, normals: Array<Vector3>, binormals: Array<Vector3>}} The Frenet Frames.
	*/
	computeFrenetFrames(segments, closed = false) {
		const normal = new Vector3();
		const tangents = [];
		const normals = [];
		const binormals = [];
		const vec = new Vector3();
		const mat = new Matrix4();
		for (let i = 0; i <= segments; i++) {
			const u = i / segments;
			tangents[i] = this.getTangentAt(u, new Vector3());
		}
		normals[0] = new Vector3();
		binormals[0] = new Vector3();
		let min = Number.MAX_VALUE;
		const tx = Math.abs(tangents[0].x);
		const ty = Math.abs(tangents[0].y);
		const tz = Math.abs(tangents[0].z);
		if (tx <= min) {
			min = tx;
			normal.set(1, 0, 0);
		}
		if (ty <= min) {
			min = ty;
			normal.set(0, 1, 0);
		}
		if (tz <= min) normal.set(0, 0, 1);
		vec.crossVectors(tangents[0], normal).normalize();
		normals[0].crossVectors(tangents[0], vec);
		binormals[0].crossVectors(tangents[0], normals[0]);
		for (let i = 1; i <= segments; i++) {
			normals[i] = normals[i - 1].clone();
			binormals[i] = binormals[i - 1].clone();
			vec.crossVectors(tangents[i - 1], tangents[i]);
			if (vec.length() > Number.EPSILON) {
				vec.normalize();
				const theta = Math.acos(clamp(tangents[i - 1].dot(tangents[i]), -1, 1));
				normals[i].applyMatrix4(mat.makeRotationAxis(vec, theta));
			}
			binormals[i].crossVectors(tangents[i], normals[i]);
		}
		if (closed === true) {
			let theta = Math.acos(clamp(normals[0].dot(normals[segments]), -1, 1));
			theta /= segments;
			if (tangents[0].dot(vec.crossVectors(normals[0], normals[segments])) > 0) theta = -theta;
			for (let i = 1; i <= segments; i++) {
				normals[i].applyMatrix4(mat.makeRotationAxis(tangents[i], theta * i));
				binormals[i].crossVectors(tangents[i], normals[i]);
			}
		}
		return {
			tangents,
			normals,
			binormals
		};
	}
	/**
	* Returns a new curve with copied values from this instance.
	*
	* @return {Curve} A clone of this instance.
	*/
	clone() {
		return new this.constructor().copy(this);
	}
	/**
	* Copies the values of the given curve to this instance.
	*
	* @param {Curve} source - The curve to copy.
	* @return {Curve} A reference to this curve.
	*/
	copy(source) {
		this.arcLengthDivisions = source.arcLengthDivisions;
		this.cacheArcLengths = null;
		return this;
	}
	/**
	* Serializes the curve into JSON.
	*
	* @return {Object} A JSON object representing the serialized curve.
	* @see {@link ObjectLoader#parse}
	*/
	toJSON() {
		const data = { metadata: {
			version: 4.7,
			type: "Curve",
			generator: "Curve.toJSON"
		} };
		data.arcLengthDivisions = this.arcLengthDivisions;
		data.type = this.type;
		return data;
	}
	/**
	* Deserializes the curve from the given JSON.
	*
	* @param {Object} json - The JSON holding the serialized curve.
	* @return {Curve} A reference to this curve.
	*/
	fromJSON(json) {
		this.arcLengthDivisions = json.arcLengthDivisions;
		this.cacheArcLengths = null;
		return this;
	}
};
function CubicPoly() {
	/**
	* Centripetal CatmullRom Curve - which is useful for avoiding
	* cusps and self-intersections in non-uniform catmull rom curves.
	* http://www.cemyuksel.com/research/catmullrom_param/catmullrom.pdf
	*
	* curve.type accepts centripetal(default), chordal and catmullrom
	* curve.tension is used for catmullrom which defaults to 0.5
	*/
	let c0 = 0, c1 = 0, c2 = 0, c3 = 0;
	function init(x0, x1, t0, t1) {
		c0 = x0;
		c1 = t0;
		c2 = -3 * x0 + 3 * x1 - 2 * t0 - t1;
		c3 = 2 * x0 - 2 * x1 + t0 + t1;
	}
	return {
		initCatmullRom: function(x0, x1, x2, x3, tension) {
			init(x1, x2, tension * (x2 - x0), tension * (x3 - x1));
		},
		initNonuniformCatmullRom: function(x0, x1, x2, x3, dt0, dt1, dt2) {
			let t1 = (x1 - x0) / dt0 - (x2 - x0) / (dt0 + dt1) + (x2 - x1) / dt1;
			let t2 = (x2 - x1) / dt1 - (x3 - x1) / (dt1 + dt2) + (x3 - x2) / dt2;
			t1 *= dt1;
			t2 *= dt1;
			init(x1, x2, t1, t2);
		},
		calc: function(t) {
			const t2 = t * t;
			const t3 = t2 * t;
			return c0 + c1 * t + c2 * t2 + c3 * t3;
		}
	};
}
const tmp = /*@__PURE__*/ new Vector3();
const tmp2 = /*@__PURE__*/ new Vector3();
const px = /*@__PURE__*/ new CubicPoly();
const py = /*@__PURE__*/ new CubicPoly();
const pz = /*@__PURE__*/ new CubicPoly();
/**
* A curve representing a Catmull-Rom spline.
*
* ```js
* //Create a closed wavey loop
* const curve = new THREE.CatmullRomCurve3( [
* 	new THREE.Vector3( -10, 0, 10 ),
* 	new THREE.Vector3( -5, 5, 5 ),
* 	new THREE.Vector3( 0, 0, 0 ),
* 	new THREE.Vector3( 5, -5, 5 ),
* 	new THREE.Vector3( 10, 0, 10 )
* ] );
*
* const points = curve.getPoints( 50 );
* const geometry = new THREE.BufferGeometry().setFromPoints( points );
*
* const material = new THREE.LineBasicMaterial( { color: 0xff0000 } );
*
* // Create the final object to add to the scene
* const curveObject = new THREE.Line( geometry, material );
* ```
*
* @augments Curve
*/
var CatmullRomCurve3 = class extends Curve {
	/**
	* Constructs a new Catmull-Rom curve.
	*
	* @param {Array<Vector3>} [points] - An array of 3D points defining the curve.
	* @param {boolean} [closed=false] - Whether the curve is closed or not.
	* @param {('centripetal'|'chordal'|'catmullrom')} [curveType='centripetal'] - The curve type.
	* @param {number} [tension=0.5] - Tension of the curve.
	*/
	constructor(points = [], closed = false, curveType = "centripetal", tension = .5) {
		super();
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isCatmullRomCurve3 = true;
		this.type = "CatmullRomCurve3";
		/**
		* An array of 3D points defining the curve.
		*
		* @type {Array<Vector3>}
		*/
		this.points = points;
		/**
		* Whether the curve is closed or not.
		*
		* @type {boolean}
		* @default false
		*/
		this.closed = closed;
		/**
		* The curve type.
		*
		* @type {('centripetal'|'chordal'|'catmullrom')}
		* @default 'centripetal'
		*/
		this.curveType = curveType;
		/**
		* Tension of the curve.
		*
		* @type {number}
		* @default 0.5
		*/
		this.tension = tension;
	}
	/**
	* Returns a point on the curve.
	*
	* @param {number} t - A interpolation factor representing a position on the curve. Must be in the range `[0,1]`.
	* @param {Vector3} [optionalTarget] - The optional target vector the result is written to.
	* @return {Vector3} The position on the curve.
	*/
	getPoint(t, optionalTarget = new Vector3()) {
		const point = optionalTarget;
		const points = this.points;
		const l = points.length;
		const p = (l - (this.closed ? 0 : 1)) * t;
		let intPoint = Math.floor(p);
		let weight = p - intPoint;
		if (this.closed) intPoint += intPoint > 0 ? 0 : (Math.floor(Math.abs(intPoint) / l) + 1) * l;
		else if (weight === 0 && intPoint === l - 1) {
			intPoint = l - 2;
			weight = 1;
		}
		let p0, p3;
		if (this.closed || intPoint > 0) p0 = points[(intPoint - 1) % l];
		else {
			tmp2.subVectors(points[0], points[1]).add(points[0]);
			p0 = tmp2;
		}
		const p1 = points[intPoint % l];
		const p2 = points[(intPoint + 1) % l];
		if (this.closed || intPoint + 2 < l) p3 = points[(intPoint + 2) % l];
		else {
			tmp.subVectors(points[l - 1], points[l - 2]).add(points[l - 1]);
			p3 = tmp;
		}
		if (this.curveType === "centripetal" || this.curveType === "chordal") {
			const pow = this.curveType === "chordal" ? .5 : .25;
			let dt0 = Math.pow(p0.distanceToSquared(p1), pow);
			let dt1 = Math.pow(p1.distanceToSquared(p2), pow);
			let dt2 = Math.pow(p2.distanceToSquared(p3), pow);
			if (dt1 < 1e-4) dt1 = 1;
			if (dt0 < 1e-4) dt0 = dt1;
			if (dt2 < 1e-4) dt2 = dt1;
			px.initNonuniformCatmullRom(p0.x, p1.x, p2.x, p3.x, dt0, dt1, dt2);
			py.initNonuniformCatmullRom(p0.y, p1.y, p2.y, p3.y, dt0, dt1, dt2);
			pz.initNonuniformCatmullRom(p0.z, p1.z, p2.z, p3.z, dt0, dt1, dt2);
		} else if (this.curveType === "catmullrom") {
			px.initCatmullRom(p0.x, p1.x, p2.x, p3.x, this.tension);
			py.initCatmullRom(p0.y, p1.y, p2.y, p3.y, this.tension);
			pz.initCatmullRom(p0.z, p1.z, p2.z, p3.z, this.tension);
		}
		point.set(px.calc(weight), py.calc(weight), pz.calc(weight));
		return point;
	}
	copy(source) {
		super.copy(source);
		this.points = [];
		for (let i = 0, l = source.points.length; i < l; i++) {
			const point = source.points[i];
			this.points.push(point.clone());
		}
		this.closed = source.closed;
		this.curveType = source.curveType;
		this.tension = source.tension;
		return this;
	}
	toJSON() {
		const data = super.toJSON();
		data.points = [];
		for (let i = 0, l = this.points.length; i < l; i++) {
			const point = this.points[i];
			data.points.push(point.toArray());
		}
		data.closed = this.closed;
		data.curveType = this.curveType;
		data.tension = this.tension;
		return data;
	}
	fromJSON(json) {
		super.fromJSON(json);
		this.points = [];
		for (let i = 0, l = json.points.length; i < l; i++) {
			const point = json.points[i];
			this.points.push(new Vector3().fromArray(point));
		}
		this.closed = json.closed;
		this.curveType = json.curveType;
		this.tension = json.tension;
		return this;
	}
};
/**
* Converts an array to a specific type.
*
* @param {TypedArray|Array} array - The array to convert.
* @param {TypedArray.constructor} type - The constructor of a typed array that defines the new type.
* @return {TypedArray} The converted array.
*/
function convertArray(array, type) {
	if (!array || array.constructor === type) return array;
	if (typeof type.BYTES_PER_ELEMENT === "number") return new type(array);
	return Array.prototype.slice.call(array);
}
/**
* Returns `true` if the given keyframe track settings hold Bezier tangent data.
*
* @param {?Object} settings - The settings of a keyframe track.
* @return {boolean} Whether both tangent arrays are defined or not.
*/
function hasTangents(settings) {
	return settings !== void 0 && settings.inTangents !== void 0 && settings.outTangents !== void 0;
}
/**
* Abstract base class of interpolants over parametric samples.
*
* The parameter domain is one dimensional, typically the time or a path
* along a curve defined by the data.
*
* The sample values can have any dimensionality and derived classes may
* apply special interpretations to the data.
*
* This class provides the interval seek in a Template Method, deferring
* the actual interpolation to derived classes.
*
* Time complexity is O(1) for linear access crossing at most two points
* and O(log N) for random access, where N is the number of positions.
*
* References: {@link http://www.oodesign.com/template-method-pattern.html}
*
* @abstract
*/
var Interpolant = class {
	/**
	* Constructs a new interpolant.
	*
	* @param {TypedArray} parameterPositions - The parameter positions hold the interpolation factors.
	* @param {TypedArray} sampleValues - The sample values.
	* @param {number} sampleSize - The sample size
	* @param {TypedArray} [resultBuffer] - The result buffer.
	*/
	constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
		/**
		* The parameter positions.
		*
		* @type {TypedArray}
		*/
		this.parameterPositions = parameterPositions;
		/**
		* A cache index.
		*
		* @private
		* @type {number}
		* @default 0
		*/
		this._cachedIndex = 0;
		/**
		* The result buffer.
		*
		* @type {TypedArray}
		*/
		this.resultBuffer = resultBuffer !== void 0 ? resultBuffer : new sampleValues.constructor(sampleSize);
		/**
		* The sample values.
		*
		* @type {TypedArray}
		*/
		this.sampleValues = sampleValues;
		/**
		* The value size.
		*
		* @type {TypedArray}
		*/
		this.valueSize = sampleSize;
		/**
		* The interpolation settings.
		*
		* @type {?Object}
		* @default null
		*/
		this.settings = null;
		/**
		* The default settings object.
		*
		* @type {Object}
		*/
		this.DefaultSettings_ = {};
	}
	/**
	* Evaluate the interpolant at position `t`.
	*
	* @param {number} t - The interpolation factor.
	* @return {TypedArray} The result buffer.
	*/
	evaluate(t) {
		const pp = this.parameterPositions;
		let i1 = this._cachedIndex, t1 = pp[i1], t0 = pp[i1 - 1];
		validate_interval: {
			seek: {
				let right;
				linear_scan: {
					forward_scan: if (!(t < t1)) {
						for (let giveUpAt = i1 + 2;;) {
							if (t1 === void 0) {
								if (t < t0) break forward_scan;
								i1 = pp.length;
								this._cachedIndex = i1;
								return this.copySampleValue_(i1 - 1);
							}
							if (i1 === giveUpAt) break;
							t0 = t1;
							t1 = pp[++i1];
							if (t < t1) break seek;
						}
						right = pp.length;
						break linear_scan;
					}
					if (!(t >= t0)) {
						const t1global = pp[1];
						if (t < t1global) {
							i1 = 2;
							t0 = t1global;
						}
						for (let giveUpAt = i1 - 2;;) {
							if (t0 === void 0) {
								this._cachedIndex = 0;
								return this.copySampleValue_(0);
							}
							if (i1 === giveUpAt) break;
							t1 = t0;
							t0 = pp[--i1 - 1];
							if (t >= t0) break seek;
						}
						right = i1;
						i1 = 0;
						break linear_scan;
					}
					break validate_interval;
				}
				while (i1 < right) {
					const mid = i1 + right >>> 1;
					if (t < pp[mid]) right = mid;
					else i1 = mid + 1;
				}
				t1 = pp[i1];
				t0 = pp[i1 - 1];
				if (t0 === void 0) {
					this._cachedIndex = 0;
					return this.copySampleValue_(0);
				}
				if (t1 === void 0) {
					i1 = pp.length;
					this._cachedIndex = i1;
					return this.copySampleValue_(i1 - 1);
				}
			}
			this._cachedIndex = i1;
			this.intervalChanged_(i1, t0, t1);
		}
		return this.interpolate_(i1, t0, t, t1);
	}
	/**
	* Returns the interpolation settings.
	*
	* @return {Object} The interpolation settings.
	*/
	getSettings_() {
		return this.settings || this.DefaultSettings_;
	}
	/**
	* Copies a sample value to the result buffer.
	*
	* @param {number} index - An index into the sample value buffer.
	* @return {TypedArray} The result buffer.
	*/
	copySampleValue_(index) {
		const result = this.resultBuffer, values = this.sampleValues, stride = this.valueSize, offset = index * stride;
		for (let i = 0; i !== stride; ++i) result[i] = values[offset + i];
		return result;
	}
	/**
	* Copies a sample value to the result buffer.
	*
	* @abstract
	* @param {number} i1 - An index into the sample value buffer.
	* @param {number} t0 - The previous interpolation factor.
	* @param {number} t - The current interpolation factor.
	* @param {number} t1 - The next interpolation factor.
	* @return {TypedArray} The result buffer.
	*/
	interpolate_() {
		throw new Error("THREE.Interpolant: Call to abstract method.");
	}
	/**
	* Optional method that is executed when the interval has changed.
	*
	* @param {number} i1 - An index into the sample value buffer.
	* @param {number} t0 - The previous interpolation factor.
	* @param {number} t1 - The next interpolation factor.
	*/
	intervalChanged_() {}
};
/**
* Fast and simple cubic spline interpolant.
*
* It was derived from a Hermitian construction setting the first derivative
* at each sample position to the linear slope between neighboring positions
* over their parameter interval.
*
* @augments Interpolant
*/
var CubicInterpolant = class extends Interpolant {
	/**
	* Constructs a new cubic interpolant.
	*
	* @param {TypedArray} parameterPositions - The parameter positions hold the interpolation factors.
	* @param {TypedArray} sampleValues - The sample values.
	* @param {number} sampleSize - The sample size
	* @param {TypedArray} [resultBuffer] - The result buffer.
	*/
	constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
		super(parameterPositions, sampleValues, sampleSize, resultBuffer);
		this._weightPrev = -0;
		this._offsetPrev = -0;
		this._weightNext = -0;
		this._offsetNext = -0;
		this.DefaultSettings_ = {
			endingStart: ZeroCurvatureEnding,
			endingEnd: ZeroCurvatureEnding
		};
	}
	intervalChanged_(i1, t0, t1) {
		const pp = this.parameterPositions;
		let iPrev = i1 - 2, iNext = i1 + 1, tPrev = pp[iPrev], tNext = pp[iNext];
		if (tPrev === void 0) switch (this.getSettings_().endingStart) {
			case ZeroSlopeEnding:
				iPrev = i1;
				tPrev = 2 * t0 - t1;
				break;
			case WrapAroundEnding:
				iPrev = pp.length - 2;
				tPrev = t0 + pp[iPrev] - pp[iPrev + 1];
				break;
			default:
				iPrev = i1;
				tPrev = t1;
		}
		if (tNext === void 0) switch (this.getSettings_().endingEnd) {
			case ZeroSlopeEnding:
				iNext = i1;
				tNext = 2 * t1 - t0;
				break;
			case WrapAroundEnding:
				iNext = 1;
				tNext = t1 + pp[1] - pp[0];
				break;
			default:
				iNext = i1 - 1;
				tNext = t0;
		}
		const halfDt = (t1 - t0) * .5, stride = this.valueSize;
		this._weightPrev = halfDt / (t0 - tPrev);
		this._weightNext = halfDt / (tNext - t1);
		this._offsetPrev = iPrev * stride;
		this._offsetNext = iNext * stride;
	}
	interpolate_(i1, t0, t, t1) {
		const result = this.resultBuffer, values = this.sampleValues, stride = this.valueSize, o1 = i1 * stride, o0 = o1 - stride, oP = this._offsetPrev, oN = this._offsetNext, wP = this._weightPrev, wN = this._weightNext, p = (t - t0) / (t1 - t0), pp = p * p, ppp = pp * p;
		const sP = -wP * ppp + 2 * wP * pp - wP * p;
		const s0 = (1 + wP) * ppp + (-1.5 - 2 * wP) * pp + (-.5 + wP) * p + 1;
		const s1 = (-1 - wN) * ppp + (1.5 + wN) * pp + .5 * p;
		const sN = wN * ppp - wN * pp;
		for (let i = 0; i !== stride; ++i) result[i] = sP * values[oP + i] + s0 * values[o0 + i] + s1 * values[o1 + i] + sN * values[oN + i];
		return result;
	}
};
/**
* A basic linear interpolant.
*
* @augments Interpolant
*/
var LinearInterpolant = class extends Interpolant {
	/**
	* Constructs a new linear interpolant.
	*
	* @param {TypedArray} parameterPositions - The parameter positions hold the interpolation factors.
	* @param {TypedArray} sampleValues - The sample values.
	* @param {number} sampleSize - The sample size
	* @param {TypedArray} [resultBuffer] - The result buffer.
	*/
	constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
		super(parameterPositions, sampleValues, sampleSize, resultBuffer);
	}
	interpolate_(i1, t0, t, t1) {
		const result = this.resultBuffer, values = this.sampleValues, stride = this.valueSize, offset1 = i1 * stride, offset0 = offset1 - stride, weight1 = (t - t0) / (t1 - t0), weight0 = 1 - weight1;
		for (let i = 0; i !== stride; ++i) result[i] = values[offset0 + i] * weight0 + values[offset1 + i] * weight1;
		return result;
	}
};
/**
* Interpolant that evaluates to the sample value at the position preceding
* the parameter.
*
* @augments Interpolant
*/
var DiscreteInterpolant = class extends Interpolant {
	/**
	* Constructs a new discrete interpolant.
	*
	* @param {TypedArray} parameterPositions - The parameter positions hold the interpolation factors.
	* @param {TypedArray} sampleValues - The sample values.
	* @param {number} sampleSize - The sample size
	* @param {TypedArray} [resultBuffer] - The result buffer.
	*/
	constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
		super(parameterPositions, sampleValues, sampleSize, resultBuffer);
	}
	interpolate_(i1) {
		return this.copySampleValue_(i1 - 1);
	}
};
/**
* A Bezier interpolant using cubic Bezier curves with 2D control points.
*
* This interpolant supports the COLLADA/Maya style of Bezier animation where
* each keyframe has explicit in/out tangent control points specified as
* 2D coordinates (time, value).
*
* Tangent data is read from `inTangents` and `outTangents` on the interpolant
* (populated by `KeyframeTrack.InterpolantFactoryMethodBezier`).
*
* For a track with N keyframes and stride S:
* - Each tangent array has N * S * 2 values
* - Layout: [k0_c0_time, k0_c0_value, k0_c1_time, k0_c1_value, ..., k0_cS_time, k0_cS_value,
*            k1_c0_time, k1_c0_value, ...]
*
* @augments Interpolant
*/
var BezierInterpolant = class extends Interpolant {
	interpolate_(i1, t0, t, t1) {
		const result = this.resultBuffer;
		const values = this.sampleValues;
		const stride = this.valueSize;
		const offset1 = i1 * stride;
		const offset0 = offset1 - stride;
		const inTangents = this.inTangents;
		const outTangents = this.outTangents;
		if (!inTangents || !outTangents) {
			const weight1 = (t - t0) / (t1 - t0);
			const weight0 = 1 - weight1;
			for (let i = 0; i !== stride; ++i) result[i] = values[offset0 + i] * weight0 + values[offset1 + i] * weight1;
			return result;
		}
		const tangentStride = stride * 2;
		const i0 = i1 - 1;
		for (let i = 0; i !== stride; ++i) {
			const v0 = values[offset0 + i];
			const v1 = values[offset1 + i];
			const outTangentOffset = i0 * tangentStride + i * 2;
			const c0x = outTangents[outTangentOffset];
			const c0y = outTangents[outTangentOffset + 1];
			const inTangentOffset = i1 * tangentStride + i * 2;
			const c1x = inTangents[inTangentOffset];
			const c1y = inTangents[inTangentOffset + 1];
			const s = solveBezierParameter(t, t0, c0x, c1x, t1);
			result[i] = cubicBezier(s, v0, c0y, c1y, v1);
		}
		return result;
	}
};
function cubicBezier(s, p0, p1, p2, p3) {
	const k = 1 - s;
	return k * k * k * p0 + 3 * k * k * s * p1 + 3 * k * s * s * p2 + s * s * s * p3;
}
function cubicBezierSlope(s, p0, p1, p2, p3) {
	const k = 1 - s;
	return 3 * k * k * (p1 - p0) + 6 * k * s * (p2 - p1) + 3 * s * s * (p3 - p2);
}
function solveBezierParameter(x, x0, x1, x2, x3) {
	let s = (x - x0) / (x3 - x0);
	for (let i = 0; i < 8; i++) {
		const error = cubicBezier(s, x0, x1, x2, x3) - x;
		if (Math.abs(error) < 1e-10) break;
		const slope = cubicBezierSlope(s, x0, x1, x2, x3);
		if (Math.abs(slope) < 1e-10) break;
		s = Math.max(0, Math.min(1, s - error / slope));
	}
	return s;
}
/**
* Represents a timed sequence of keyframes, which are composed of lists of
* times and related values, and which are used to animate a specific property
* of an object.
*/
var KeyframeTrack = class {
	/**
	* Constructs a new keyframe track.
	*
	* @param {string} name - The keyframe track's name.
	* @param {Array<number>} times - A list of keyframe times.
	* @param {Array<number|string|boolean>} values - A list of keyframe values.
	* @param {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth|InterpolateBezier)} [interpolation] - The interpolation type.
	*/
	constructor(name, times, values, interpolation) {
		if (name === void 0) throw new Error("THREE.KeyframeTrack: track name is undefined");
		if (times === void 0 || times.length === 0) throw new Error("THREE.KeyframeTrack: no keyframes in track named " + name);
		/**
		* The track's name can refer to morph targets or bones or
		* possibly other values within an animated object. See {@link PropertyBinding#parseTrackName}
		* for the forms of strings that can be parsed for property binding.
		*
		* @type {string}
		*/
		this.name = name;
		/**
		* The keyframe times.
		*
		* @type {Float32Array}
		*/
		this.times = convertArray(times, this.TimeBufferType);
		/**
		* The keyframe values.
		*
		* @type {Float32Array}
		*/
		this.values = convertArray(values, this.ValueBufferType);
		this.setInterpolation(interpolation || this.DefaultInterpolation);
	}
	/**
	* Converts the keyframe track to JSON.
	*
	* @static
	* @param {KeyframeTrack} track - The keyframe track to serialize.
	* @return {Object} The serialized keyframe track as JSON.
	*/
	static toJSON(track) {
		const trackType = track.constructor;
		let json;
		if (trackType.toJSON !== this.toJSON) json = trackType.toJSON(track);
		else {
			json = {
				"name": track.name,
				"times": convertArray(track.times, Array),
				"values": convertArray(track.values, Array)
			};
			const interpolation = track.getInterpolation();
			if (interpolation !== track.DefaultInterpolation) json.interpolation = interpolation;
			if (hasTangents(track.settings)) json.settings = {
				inTangents: convertArray(track.settings.inTangents, Array),
				outTangents: convertArray(track.settings.outTangents, Array)
			};
		}
		json.type = track.ValueTypeName;
		return json;
	}
	/**
	* Factory method for creating a new discrete interpolant.
	*
	* @static
	* @param {TypedArray} [result] - The result buffer.
	* @return {DiscreteInterpolant} The new interpolant.
	*/
	InterpolantFactoryMethodDiscrete(result) {
		return new DiscreteInterpolant(this.times, this.values, this.getValueSize(), result);
	}
	/**
	* Factory method for creating a new linear interpolant.
	*
	* @static
	* @param {TypedArray} [result] - The result buffer.
	* @return {LinearInterpolant} The new interpolant.
	*/
	InterpolantFactoryMethodLinear(result) {
		return new LinearInterpolant(this.times, this.values, this.getValueSize(), result);
	}
	/**
	* Factory method for creating a new smooth interpolant.
	*
	* @static
	* @param {TypedArray} [result] - The result buffer.
	* @return {CubicInterpolant} The new interpolant.
	*/
	InterpolantFactoryMethodSmooth(result) {
		return new CubicInterpolant(this.times, this.values, this.getValueSize(), result);
	}
	/**
	* Factory method for creating a new Bezier interpolant.
	*
	* The Bezier interpolant requires tangent data to be set via the `settings` property
	* on the track before creating the interpolant. The settings should contain:
	* - `inTangents`: Float32Array with [time, value] pairs per keyframe per component
	* - `outTangents`: Float32Array with [time, value] pairs per keyframe per component
	*
	* @static
	* @param {TypedArray} [result] - The result buffer.
	* @return {BezierInterpolant} The new interpolant.
	*/
	InterpolantFactoryMethodBezier(result) {
		const interpolant = new BezierInterpolant(this.times, this.values, this.getValueSize(), result);
		if (this.settings) {
			interpolant.inTangents = this.settings.inTangents;
			interpolant.outTangents = this.settings.outTangents;
		}
		return interpolant;
	}
	/**
	* Defines the interpolation factor method for this keyframe track.
	*
	* @param {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth|InterpolateBezier)} interpolation - The interpolation type.
	* @return {KeyframeTrack} A reference to this keyframe track.
	*/
	setInterpolation(interpolation) {
		let factoryMethod;
		switch (interpolation) {
			case InterpolateDiscrete:
				factoryMethod = this.InterpolantFactoryMethodDiscrete;
				break;
			case InterpolateLinear:
				factoryMethod = this.InterpolantFactoryMethodLinear;
				break;
			case InterpolateSmooth:
				factoryMethod = this.InterpolantFactoryMethodSmooth;
				break;
			case InterpolateBezier: factoryMethod = this.InterpolantFactoryMethodBezier;
		}
		if (factoryMethod === void 0) {
			const message = "unsupported interpolation for " + this.ValueTypeName + " keyframe track named " + this.name;
			if (this.createInterpolant === void 0) {
				if (interpolation !== this.DefaultInterpolation) this.setInterpolation(this.DefaultInterpolation);
				else throw new Error(message);
			}
			warn("KeyframeTrack:", message);
			return this;
		}
		this.createInterpolant = factoryMethod;
		return this;
	}
	/**
	* Returns the current interpolation type.
	*
	* @return {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth|InterpolateBezier)} The interpolation type.
	*/
	getInterpolation() {
		switch (this.createInterpolant) {
			case this.InterpolantFactoryMethodDiscrete: return InterpolateDiscrete;
			case this.InterpolantFactoryMethodLinear: return InterpolateLinear;
			case this.InterpolantFactoryMethodSmooth: return InterpolateSmooth;
			case this.InterpolantFactoryMethodBezier: return InterpolateBezier;
		}
	}
	/**
	* Returns the value size.
	*
	* @return {number} The value size.
	*/
	getValueSize() {
		return this.values.length / this.times.length;
	}
	/**
	* Moves all keyframes either forward or backward in time.
	*
	* @param {number} timeOffset - The offset to move the time values.
	* @return {KeyframeTrack} A reference to this keyframe track.
	*/
	shift(timeOffset) {
		if (timeOffset !== 0) {
			const times = this.times;
			for (let i = 0, n = times.length; i !== n; ++i) times[i] += timeOffset;
			if (hasTangents(this.settings)) {
				shiftTangentTimes(this.settings.inTangents, timeOffset);
				shiftTangentTimes(this.settings.outTangents, timeOffset);
			}
		}
		return this;
	}
	/**
	* Scale all keyframe times by a factor (useful for frame - seconds conversions).
	*
	* @param {number} timeScale - The time scale.
	* @return {KeyframeTrack} A reference to this keyframe track.
	*/
	scale(timeScale) {
		if (timeScale !== 1) {
			const times = this.times;
			for (let i = 0, n = times.length; i !== n; ++i) times[i] *= timeScale;
			if (hasTangents(this.settings)) {
				scaleTangentTimes(this.settings.inTangents, timeScale);
				scaleTangentTimes(this.settings.outTangents, timeScale);
			}
		}
		return this;
	}
	/**
	* Removes keyframes before and after animation without changing any values within the defined time range.
	*
	* Note: The method does not shift around keys to the start of the track time, because for interpolated
	* keys this will change their values
	*
	* @param {number} startTime - The start time.
	* @param {number} endTime - The end time.
	* @return {KeyframeTrack} A reference to this keyframe track.
	*/
	trim(startTime, endTime) {
		const times = this.times, nKeys = times.length;
		let from = 0, to = nKeys - 1;
		while (from !== nKeys && times[from] < startTime) ++from;
		while (to !== -1 && times[to] > endTime) --to;
		++to;
		if (from !== 0 || to !== nKeys) {
			if (from >= to) {
				to = Math.max(to, 1);
				from = to - 1;
			}
			const stride = this.getValueSize();
			this.times = times.slice(from, to);
			this.values = this.values.slice(from * stride, to * stride);
		}
		return this;
	}
	/**
	* Performs minimal validation on the keyframe track. Returns `true` if the values
	* are valid.
	*
	* @return {boolean} Whether the keyframes are valid or not.
	*/
	validate() {
		let valid = true;
		const valueSize = this.getValueSize();
		if (valueSize - Math.floor(valueSize) !== 0) {
			error("KeyframeTrack: Invalid value size in track.", this);
			valid = false;
		}
		const times = this.times, values = this.values, nKeys = times.length;
		if (nKeys === 0) {
			error("KeyframeTrack: Track is empty.", this);
			valid = false;
		}
		let prevTime = null;
		for (let i = 0; i !== nKeys; i++) {
			const currTime = times[i];
			if (typeof currTime === "number" && isNaN(currTime)) {
				error("KeyframeTrack: Time is not a valid number.", this, i, currTime);
				valid = false;
				break;
			}
			if (prevTime !== null && prevTime > currTime) {
				error("KeyframeTrack: Out of order keys.", this, i, currTime, prevTime);
				valid = false;
				break;
			}
			prevTime = currTime;
		}
		if (values !== void 0) {
			if (isTypedArray(values)) for (let i = 0, n = values.length; i !== n; ++i) {
				const value = values[i];
				if (isNaN(value)) {
					error("KeyframeTrack: Value is not a valid number.", this, i, value);
					valid = false;
					break;
				}
			}
		}
		return valid;
	}
	/**
	* Optimizes this keyframe track by removing equivalent sequential keys (which are
	* common in morph target sequences).
	*
	* @return {KeyframeTrack} A reference to this keyframe track.
	*/
	optimize() {
		const times = this.times.slice(), values = this.values.slice(), stride = this.getValueSize(), smoothInterpolation = this.getInterpolation() === InterpolateSmooth, lastIndex = times.length - 1;
		let writeIndex = 1;
		for (let i = 1; i < lastIndex; ++i) {
			let keep = false;
			const time = times[i];
			if (time !== times[i + 1] && (i !== 1 || time !== times[0])) {
				if (!smoothInterpolation) {
					const offset = i * stride, offsetP = offset - stride, offsetN = offset + stride;
					for (let j = 0; j !== stride; ++j) {
						const value = values[offset + j];
						if (value !== values[offsetP + j] || value !== values[offsetN + j]) {
							keep = true;
							break;
						}
					}
				} else keep = true;
			}
			if (keep) {
				if (i !== writeIndex) {
					times[writeIndex] = times[i];
					const readOffset = i * stride, writeOffset = writeIndex * stride;
					for (let j = 0; j !== stride; ++j) values[writeOffset + j] = values[readOffset + j];
				}
				++writeIndex;
			}
		}
		if (lastIndex > 0) {
			times[writeIndex] = times[lastIndex];
			for (let readOffset = lastIndex * stride, writeOffset = writeIndex * stride, j = 0; j !== stride; ++j) values[writeOffset + j] = values[readOffset + j];
			++writeIndex;
		}
		if (writeIndex !== times.length) {
			this.times = times.slice(0, writeIndex);
			this.values = values.slice(0, writeIndex * stride);
		} else {
			this.times = times;
			this.values = values;
		}
		return this;
	}
	/**
	* Returns a new keyframe track with copied values from this instance.
	*
	* @return {KeyframeTrack} A clone of this instance.
	*/
	clone() {
		const times = this.times.slice();
		const values = this.values.slice();
		const track = new this.constructor(this.name, times, values);
		track.createInterpolant = this.createInterpolant;
		if (hasTangents(this.settings)) track.settings = {
			inTangents: this.settings.inTangents.slice(),
			outTangents: this.settings.outTangents.slice()
		};
		return track;
	}
};
function shiftTangentTimes(tangents, timeOffset) {
	for (let i = 0, n = tangents.length; i !== n; i += 2) tangents[i] += timeOffset;
}
function scaleTangentTimes(tangents, timeScale) {
	for (let i = 0, n = tangents.length; i !== n; i += 2) tangents[i] *= timeScale;
}
/**
* The value type name.
*
* @type {string}
* @default ''
*/
KeyframeTrack.prototype.ValueTypeName = "";
/**
* The time buffer type of this keyframe track.
*
* @type {TypedArray|Array}
* @default Float32Array.constructor
*/
KeyframeTrack.prototype.TimeBufferType = Float32Array;
/**
* The value buffer type of this keyframe track.
*
* @type {TypedArray|Array}
* @default Float32Array.constructor
*/
KeyframeTrack.prototype.ValueBufferType = Float32Array;
/**
* The default interpolation type of this keyframe track.
*
* @type {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth|InterpolateBezier)}
* @default InterpolateLinear
*/
KeyframeTrack.prototype.DefaultInterpolation = InterpolateLinear;
/**
* A track for boolean keyframe values.
*
* @augments KeyframeTrack
*/
var BooleanKeyframeTrack = class extends KeyframeTrack {
	/**
	* Constructs a new boolean keyframe track.
	*
	* This keyframe track type has no `interpolation` parameter because the
	* interpolation is always discrete.
	*
	* @param {string} name - The keyframe track's name.
	* @param {Array<number>} times - A list of keyframe times.
	* @param {Array<boolean>} values - A list of keyframe values.
	*/
	constructor(name, times, values) {
		super(name, times, values);
	}
};
/**
* The value type name.
*
* @type {string}
* @default 'bool'
*/
BooleanKeyframeTrack.prototype.ValueTypeName = "bool";
/**
* The value buffer type of this keyframe track.
*
* @type {TypedArray|Array}
* @default Array.constructor
*/
BooleanKeyframeTrack.prototype.ValueBufferType = Array;
/**
* The default interpolation type of this keyframe track.
*
* @type {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth)}
* @default InterpolateDiscrete
*/
BooleanKeyframeTrack.prototype.DefaultInterpolation = InterpolateDiscrete;
BooleanKeyframeTrack.prototype.InterpolantFactoryMethodLinear = void 0;
BooleanKeyframeTrack.prototype.InterpolantFactoryMethodSmooth = void 0;
/**
* A track for color keyframe values.
*
* @augments KeyframeTrack
*/
var ColorKeyframeTrack = class extends KeyframeTrack {
	/**
	* Constructs a new color keyframe track.
	*
	* @param {string} name - The keyframe track's name.
	* @param {Array<number>} times - A list of keyframe times.
	* @param {Array<number>} values - A list of keyframe values.
	* @param {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth)} [interpolation] - The interpolation type.
	*/
	constructor(name, times, values, interpolation) {
		super(name, times, values, interpolation);
	}
};
/**
* The value type name.
*
* @type {string}
* @default 'color'
*/
ColorKeyframeTrack.prototype.ValueTypeName = "color";
/**
* A track for numeric keyframe values.
*
* @augments KeyframeTrack
*/
var NumberKeyframeTrack = class extends KeyframeTrack {
	/**
	* Constructs a new number keyframe track.
	*
	* @param {string} name - The keyframe track's name.
	* @param {Array<number>} times - A list of keyframe times.
	* @param {Array<number>} values - A list of keyframe values.
	* @param {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth)} [interpolation] - The interpolation type.
	*/
	constructor(name, times, values, interpolation) {
		super(name, times, values, interpolation);
	}
};
/**
* The value type name.
*
* @type {string}
* @default 'number'
*/
NumberKeyframeTrack.prototype.ValueTypeName = "number";
/**
* Spherical linear unit quaternion interpolant.
*
* @augments Interpolant
*/
var QuaternionLinearInterpolant = class extends Interpolant {
	/**
	* Constructs a new SLERP interpolant.
	*
	* @param {TypedArray} parameterPositions - The parameter positions hold the interpolation factors.
	* @param {TypedArray} sampleValues - The sample values.
	* @param {number} sampleSize - The sample size
	* @param {TypedArray} [resultBuffer] - The result buffer.
	*/
	constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
		super(parameterPositions, sampleValues, sampleSize, resultBuffer);
	}
	interpolate_(i1, t0, t, t1) {
		const result = this.resultBuffer, values = this.sampleValues, stride = this.valueSize, alpha = (t - t0) / (t1 - t0);
		let offset = i1 * stride;
		for (let end = offset + stride; offset !== end; offset += 4) Quaternion.slerpFlat(result, 0, values, offset - stride, values, offset, alpha);
		return result;
	}
};
/**
* A track for Quaternion keyframe values.
*
* @augments KeyframeTrack
*/
var QuaternionKeyframeTrack = class extends KeyframeTrack {
	/**
	* Constructs a new Quaternion keyframe track.
	*
	* @param {string} name - The keyframe track's name.
	* @param {Array<number>} times - A list of keyframe times.
	* @param {Array<number>} values - A list of keyframe values.
	* @param {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth)} [interpolation] - The interpolation type.
	*/
	constructor(name, times, values, interpolation) {
		super(name, times, values, interpolation);
	}
	/**
	* Overwritten so the method returns Quaternion based interpolant.
	*
	* @static
	* @param {TypedArray} [result] - The result buffer.
	* @return {QuaternionLinearInterpolant} The new interpolant.
	*/
	InterpolantFactoryMethodLinear(result) {
		return new QuaternionLinearInterpolant(this.times, this.values, this.getValueSize(), result);
	}
};
/**
* The value type name.
*
* @type {string}
* @default 'quaternion'
*/
QuaternionKeyframeTrack.prototype.ValueTypeName = "quaternion";
QuaternionKeyframeTrack.prototype.InterpolantFactoryMethodSmooth = void 0;
/**
* A track for string keyframe values.
*
* @augments KeyframeTrack
*/
var StringKeyframeTrack = class extends KeyframeTrack {
	/**
	* Constructs a new string keyframe track.
	*
	* This keyframe track type has no `interpolation` parameter because the
	* interpolation is always discrete.
	*
	* @param {string} name - The keyframe track's name.
	* @param {Array<number>} times - A list of keyframe times.
	* @param {Array<string>} values - A list of keyframe values.
	*/
	constructor(name, times, values) {
		super(name, times, values);
	}
};
/**
* The value type name.
*
* @type {string}
* @default 'string'
*/
StringKeyframeTrack.prototype.ValueTypeName = "string";
/**
* The value buffer type of this keyframe track.
*
* @type {TypedArray|Array}
* @default Array.constructor
*/
StringKeyframeTrack.prototype.ValueBufferType = Array;
/**
* The default interpolation type of this keyframe track.
*
* @type {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth)}
* @default InterpolateDiscrete
*/
StringKeyframeTrack.prototype.DefaultInterpolation = InterpolateDiscrete;
StringKeyframeTrack.prototype.InterpolantFactoryMethodLinear = void 0;
StringKeyframeTrack.prototype.InterpolantFactoryMethodSmooth = void 0;
/**
* A track for vector keyframe values.
*
* @augments KeyframeTrack
*/
var VectorKeyframeTrack = class extends KeyframeTrack {
	/**
	* Constructs a new vector keyframe track.
	*
	* @param {string} name - The keyframe track's name.
	* @param {Array<number>} times - A list of keyframe times.
	* @param {Array<number>} values - A list of keyframe values.
	* @param {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth)} [interpolation] - The interpolation type.
	*/
	constructor(name, times, values, interpolation) {
		super(name, times, values, interpolation);
	}
};
/**
* The value type name.
*
* @type {string}
* @default 'vector'
*/
VectorKeyframeTrack.prototype.ValueTypeName = "vector";
/**
* Handles and keeps track of loaded and pending data. A default global
* instance of this class is created and used by loaders if not supplied
* manually.
*
* In general that should be sufficient, however there are times when it can
* be useful to have separate loaders - for example if you want to show
* separate loading bars for objects and textures.
*
* ```js
* const manager = new THREE.LoadingManager();
* manager.onLoad = () => console.log( 'Loading complete!' );
*
* const loader1 = new OBJLoader( manager );
* const loader2 = new ColladaLoader( manager );
* ```
*/
var LoadingManager = class {
	/**
	* Constructs a new loading manager.
	*
	* @param {Function} [onLoad] - Executes when all items have been loaded.
	* @param {Function} [onProgress] - Executes when single items have been loaded.
	* @param {Function} [onError] - Executes when an error occurs.
	*/
	constructor(onLoad, onProgress, onError) {
		const scope = this;
		let isLoading = false;
		let itemsLoaded = 0;
		let itemsTotal = 0;
		let urlModifier = void 0;
		const handlers = [];
		/**
		* Executes when an item starts loading.
		*
		* @type {Function|undefined}
		* @default undefined
		*/
		this.onStart = void 0;
		/**
		* Executes when all items have been loaded.
		*
		* @type {Function|undefined}
		* @default undefined
		*/
		this.onLoad = onLoad;
		/**
		* Executes when single items have been loaded.
		*
		* @type {Function|undefined}
		* @default undefined
		*/
		this.onProgress = onProgress;
		/**
		* Executes when an error occurs.
		*
		* @type {Function|undefined}
		* @default undefined
		*/
		this.onError = onError;
		/**
		* Used for aborting ongoing requests in loaders using this manager.
		*
		* @private
		* @type {AbortController | null}
		*/
		this._abortController = null;
		/**
		* This should be called by any loader using the manager when the loader
		* starts loading an item.
		*
		* @param {string} url - The URL to load.
		*/
		this.itemStart = function(url) {
			itemsTotal++;
			if (isLoading === false) {
				if (scope.onStart !== void 0) scope.onStart(url, itemsLoaded, itemsTotal);
			}
			isLoading = true;
		};
		/**
		* This should be called by any loader using the manager when the loader
		* ended loading an item.
		*
		* @param {string} url - The URL of the loaded item.
		*/
		this.itemEnd = function(url) {
			itemsLoaded++;
			if (scope.onProgress !== void 0) scope.onProgress(url, itemsLoaded, itemsTotal);
			if (itemsLoaded === itemsTotal) {
				isLoading = false;
				if (scope.onLoad !== void 0) scope.onLoad();
			}
		};
		/**
		* This should be called by any loader using the manager when the loader
		* encounters an error when loading an item.
		*
		* @param {string} url - The URL of the item that produces an error.
		*/
		this.itemError = function(url) {
			if (scope.onError !== void 0) scope.onError(url);
		};
		/**
		* Given a URL, uses the URL modifier callback (if any) and returns a
		* resolved URL. If no URL modifier is set, returns the original URL.
		*
		* @param {string} url - The URL to load.
		* @return {string} The resolved URL.
		*/
		this.resolveURL = function(url) {
			url = url.normalize("NFC");
			if (urlModifier) return urlModifier(url);
			return url;
		};
		/**
		* If provided, the callback will be passed each resource URL before a
		* request is sent. The callback may return the original URL, or a new URL to
		* override loading behavior. This behavior can be used to load assets from
		* .ZIP files, drag-and-drop APIs, and Data URIs.
		*
		* ```js
		* const blobs = {'fish.gltf': blob1, 'diffuse.png': blob2, 'normal.png': blob3};
		*
		* const manager = new THREE.LoadingManager();
		*
		* // Initialize loading manager with URL callback.
		* const objectURLs = [];
		* manager.setURLModifier( ( url ) => {
		*
		* 	url = URL.createObjectURL( blobs[ url ] );
		* 	objectURLs.push( url );
		* 	return url;
		*
		* } );
		*
		* // Load as usual, then revoke the blob URLs.
		* const loader = new GLTFLoader( manager );
		* loader.load( 'fish.gltf', (gltf) => {
		*
		* 	scene.add( gltf.scene );
		* 	objectURLs.forEach( ( url ) => URL.revokeObjectURL( url ) );
		*
		* } );
		* ```
		*
		* @param {function(string):string} transform - URL modifier callback. Called with an URL and must return a resolved URL.
		* @return {LoadingManager} A reference to this loading manager.
		*/
		this.setURLModifier = function(transform) {
			urlModifier = transform;
			return this;
		};
		/**
		* Registers a loader with the given regular expression. Can be used to
		* define what loader should be used in order to load specific files. A
		* typical use case is to overwrite the default loader for textures.
		*
		* ```js
		* // add handler for TGA textures
		* manager.addHandler( /\.tga$/i, new TGALoader() );
		* ```
		*
		* @param {string} regex - A regular expression.
		* @param {Loader} loader - A loader that should handle matched cases.
		* @return {LoadingManager} A reference to this loading manager.
		*/
		this.addHandler = function(regex, loader) {
			handlers.push(regex, loader);
			return this;
		};
		/**
		* Removes the loader for the given regular expression.
		*
		* @param {string} regex - A regular expression.
		* @return {LoadingManager} A reference to this loading manager.
		*/
		this.removeHandler = function(regex) {
			const index = handlers.indexOf(regex);
			if (index !== -1) handlers.splice(index, 2);
			return this;
		};
		/**
		* Can be used to retrieve the registered loader for the given file path.
		*
		* @param {string} file - The file path.
		* @return {?Loader} The registered loader. Returns `null` if no loader was found.
		*/
		this.getHandler = function(file) {
			for (let i = 0, l = handlers.length; i < l; i += 2) {
				const regex = handlers[i];
				const loader = handlers[i + 1];
				if (regex.global) regex.lastIndex = 0;
				if (regex.test(file)) return loader;
			}
			return null;
		};
		/**
		* Can be used to abort ongoing loading requests in loaders using this manager.
		* The abort only works if the loaders implement {@link Loader#abort} and `AbortSignal.any()`
		* is supported in the browser.
		*
		* @return {LoadingManager} A reference to this loading manager.
		*/
		this.abort = function() {
			this.abortController.abort();
			this._abortController = null;
			return this;
		};
	}
	/**
	* Used for aborting ongoing requests in loaders using this manager.
	*
	* @type {AbortController}
	*/
	get abortController() {
		if (!this._abortController) this._abortController = new AbortController();
		return this._abortController;
	}
};
/**
* The global default loading manager.
*
* @constant
* @type {LoadingManager}
*/
const DefaultLoadingManager = /*@__PURE__*/ new LoadingManager();
/**
* Abstract base class for loaders.
*
* @abstract
*/
var Loader = class {
	/**
	* Constructs a new loader.
	*
	* @param {LoadingManager} [manager] - The loading manager.
	*/
	constructor(manager) {
		/**
		* The loading manager.
		*
		* @type {LoadingManager}
		* @default DefaultLoadingManager
		*/
		this.manager = manager !== void 0 ? manager : DefaultLoadingManager;
		/**
		* The crossOrigin string to implement CORS for loading the url from a
		* different domain that allows CORS.
		*
		* @type {string}
		* @default 'anonymous'
		*/
		this.crossOrigin = "anonymous";
		/**
		* Whether the XMLHttpRequest uses credentials.
		*
		* @type {boolean}
		* @default false
		*/
		this.withCredentials = false;
		/**
		* The base path from which the asset will be loaded.
		*
		* @type {string}
		*/
		this.path = "";
		/**
		* The base path from which additional resources like textures will be loaded.
		*
		* @type {string}
		*/
		this.resourcePath = "";
		/**
		* The [request header](https://developer.mozilla.org/en-US/docs/Glossary/Request_header)
		* used in HTTP request.
		*
		* @type {Object<string, any>}
		*/
		this.requestHeader = {};
		/**
		* The request priority hint. Image loaders use `HTMLImageElement.fetchPriority`.
		*
		* @type {('high'|'low'|'auto')}
		* @default 'auto'
		*/
		this.priority = "auto";
		/**
		* The HTTP cache mode passed to `fetch()`. This does not affect {@link Cache}
		* or loaders using `HTMLImageElement`.
		*
		* @type {('default'|'no-store'|'reload'|'no-cache'|'force-cache')}
		* @default 'default'
		*/
		this.cache = "default";
		if (typeof __THREE_DEVTOOLS__ !== "undefined") __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
	}
	/**
	* This method needs to be implemented by all concrete loaders. It holds the
	* logic for loading assets from the backend.
	*
	* @abstract
	* @param {string} url - The path/URL of the file to be loaded.
	* @param {Function} onLoad - Executed when the loading process has been finished.
	* @param {onProgressCallback} [onProgress] - Executed while the loading is in progress.
	* @param {onErrorCallback} [onError] - Executed when errors occur.
	*/
	load() {}
	/**
	* A async version of {@link Loader#load}.
	*
	* @param {string} url - The path/URL of the file to be loaded.
	* @param {onProgressCallback} [onProgress] - Executed while the loading is in progress.
	* @return {Promise} A Promise that resolves when the asset has been loaded.
	*/
	loadAsync(url, onProgress) {
		const scope = this;
		return new Promise(function(resolve, reject) {
			scope.load(url, resolve, onProgress, reject);
		});
	}
	/**
	* This method needs to be implemented by all concrete loaders. It holds the
	* logic for parsing the asset into three.js entities.
	*
	* @abstract
	* @param {any} data - The data to parse.
	*/
	parse() {}
	/**
	* Sets the `crossOrigin` String to implement CORS for loading the URL
	* from a different domain that allows CORS.
	*
	* @param {string} crossOrigin - The `crossOrigin` value.
	* @return {Loader} A reference to this instance.
	*/
	setCrossOrigin(crossOrigin) {
		this.crossOrigin = crossOrigin;
		return this;
	}
	/**
	* Whether the XMLHttpRequest uses credentials such as cookies, authorization
	* headers or TLS client certificates, see [XMLHttpRequest.withCredentials](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/withCredentials).
	*
	* Note: This setting has no effect if you are loading files locally or from the same domain.
	*
	* @param {boolean} value - The `withCredentials` value.
	* @return {Loader} A reference to this instance.
	*/
	setWithCredentials(value) {
		this.withCredentials = value;
		return this;
	}
	/**
	* Sets the base path for the asset.
	*
	* @param {string} path - The base path.
	* @return {Loader} A reference to this instance.
	*/
	setPath(path) {
		this.path = path;
		return this;
	}
	/**
	* Sets the base path for dependent resources like textures.
	*
	* @param {string} resourcePath - The resource path.
	* @return {Loader} A reference to this instance.
	*/
	setResourcePath(resourcePath) {
		this.resourcePath = resourcePath;
		return this;
	}
	/**
	* Sets the given request header.
	*
	* @param {Object} requestHeader - A [request header](https://developer.mozilla.org/en-US/docs/Glossary/Request_header)
	* for configuring the HTTP request.
	* @return {Loader} A reference to this instance.
	*/
	setRequestHeader(requestHeader) {
		this.requestHeader = requestHeader;
		return this;
	}
	/**
	* Sets a browser scheduling hint. Browsers may ignore this hint.
	* Internally created loaders inherit it. Loaders supplied by the application
	* (for example decoder loaders or loading manager handlers) retain their own settings.
	*
	* @param {('high'|'low'|'auto')} value - The request priority hint.
	* @return {Loader} A reference to this instance.
	*/
	setPriority(value) {
		this.priority = value;
		return this;
	}
	/**
	* Sets the HTTP cache mode for fetch requests. `no-cache` revalidates cached
	* responses; `no-store` bypasses the HTTP cache. This does not affect
	* {@link Cache} or image element requests.
	*
	* @param {('default'|'no-store'|'reload'|'no-cache'|'force-cache')} value - The HTTP cache mode.
	* @return {Loader} A reference to this instance.
	*/
	setCache(value) {
		this.cache = value;
		return this;
	}
	/**
	* This method can be implemented in loaders for aborting ongoing requests.
	*
	* @abstract
	* @return {Loader} A reference to this instance.
	*/
	abort() {
		return this;
	}
};
/**
* Callback for onProgress in loaders.
*
* @callback onProgressCallback
* @param {ProgressEvent} event - An instance of `ProgressEvent` that represents the current loading status.
*/
/**
* Callback for onError in loaders.
*
* @callback onErrorCallback
* @param {Error} error - The error which occurred during the loading process.
*/
/**
* The default material name that is used by loaders
* when creating materials for loaded 3D objects.
*
* Note: Not all loaders might honor this setting.
*
* @static
* @type {string}
* @default '__DEFAULT'
*/
Loader.DEFAULT_MATERIAL_NAME = "__DEFAULT";
const _RESERVED_CHARS_RE = "\\[\\]\\.:\\/";
const _reservedRe = /* @__PURE__ */ new RegExp("[\\[\\]\\.:\\/]", "g");
const _wordChar = "[^\\[\\]\\.:\\/]";
const _wordCharOrDot = "[^" + _RESERVED_CHARS_RE.replace("\\.", "") + "]";
const _directoryRe = /*@__PURE__*/ /((?:WC+[\/:])*)/.source.replace("WC", _wordChar);
const _nodeRe = /*@__PURE__*/ /(WCOD+)?/.source.replace("WCOD", _wordCharOrDot);
const _objectRe = /*@__PURE__*/ /(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC", _wordChar);
const _propertyRe = /*@__PURE__*/ /\.(WC+)(?:\[(.+)\])?/.source.replace("WC", _wordChar);
const _trackRe = new RegExp("^" + _directoryRe + _nodeRe + _objectRe + _propertyRe + "$");
const _supportedObjectNames = [
	"material",
	"materials",
	"bones",
	"map"
];
var Composite = class {
	constructor(targetGroup, path, optionalParsedPath) {
		const parsedPath = optionalParsedPath || PropertyBinding.parseTrackName(path);
		this._targetGroup = targetGroup;
		this._bindings = targetGroup.subscribe_(path, parsedPath);
	}
	getValue(array, offset) {
		this.bind();
		const firstValidIndex = this._targetGroup.nCachedObjects_, binding = this._bindings[firstValidIndex];
		if (binding !== void 0) binding.getValue(array, offset);
	}
	setValue(array, offset) {
		const bindings = this._bindings;
		for (let i = this._targetGroup.nCachedObjects_, n = bindings.length; i !== n; ++i) bindings[i].setValue(array, offset);
	}
	bind() {
		const bindings = this._bindings;
		for (let i = this._targetGroup.nCachedObjects_, n = bindings.length; i !== n; ++i) bindings[i].bind();
	}
	unbind() {
		const bindings = this._bindings;
		for (let i = this._targetGroup.nCachedObjects_, n = bindings.length; i !== n; ++i) bindings[i].unbind();
	}
};
/**
* This holds a reference to a real property in the scene graph; used internally.
*/
var PropertyBinding = class PropertyBinding {
	/**
	* Constructs a new property binding.
	*
	* @param {Object} rootNode - The root node.
	* @param {string} path - The path.
	* @param {?Object} [parsedPath] - The parsed path.
	*/
	constructor(rootNode, path, parsedPath) {
		/**
		* The object path to the animated property.
		*
		* @type {string}
		*/
		this.path = path;
		/**
		* An object holding information about the path.
		*
		* @type {Object}
		*/
		this.parsedPath = parsedPath || PropertyBinding.parseTrackName(path);
		/**
		* The object owns the animated property.
		*
		* @type {?Object}
		*/
		this.node = PropertyBinding.findNode(rootNode, this.parsedPath.nodeName);
		/**
		* The root node.
		*
		* @type {Object3D|Skeleton}
		*/
		this.rootNode = rootNode;
		this.getValue = this._getValue_unbound;
		this.setValue = this._setValue_unbound;
	}
	/**
	* Factory method for creating a property binding from the given parameters.
	*
	* @static
	* @param {Object} root - The root node.
	* @param {string} path - The path.
	* @param {?Object} [parsedPath] - The parsed path.
	* @return {PropertyBinding|Composite} The created property binding or composite.
	*/
	static create(root, path, parsedPath) {
		if (!(root && root.isAnimationObjectGroup)) return new PropertyBinding(root, path, parsedPath);
		else return new PropertyBinding.Composite(root, path, parsedPath);
	}
	/**
	* Replaces spaces with underscores and removes unsupported characters from
	* node names, to ensure compatibility with parseTrackName().
	*
	* @param {string} name - Node name to be sanitized.
	* @return {string} The sanitized node name.
	*/
	static sanitizeNodeName(name) {
		return name.replace(/\s/g, "_").replace(_reservedRe, "");
	}
	/**
	* Parses the given track name (an object path to an animated property) and
	* returns an object with information about the path. Matches strings in the following forms:
	*
	* - nodeName.property
	* - nodeName.property[accessor]
	* - nodeName.material.property[accessor]
	* - uuid.property[accessor]
	* - uuid.objectName[objectIndex].propertyName[propertyIndex]
	* - parentName/nodeName.property
	* - parentName/parentName/nodeName.property[index]
	* - .bone[Armature.DEF_cog].position
	* - scene:helium_balloon_model:helium_balloon_model.position
	*
	* @static
	* @param {string} trackName - The track name to parse.
	* @return {Object} The parsed track name as an object.
	*/
	static parseTrackName(trackName) {
		const matches = _trackRe.exec(trackName);
		if (matches === null) throw new Error("THREE.PropertyBinding: Cannot parse trackName: " + trackName);
		const results = {
			nodeName: matches[2],
			objectName: matches[3],
			objectIndex: matches[4],
			propertyName: matches[5],
			propertyIndex: matches[6]
		};
		const lastDot = results.nodeName && results.nodeName.lastIndexOf(".");
		if (lastDot !== void 0 && lastDot !== -1) {
			const objectName = results.nodeName.substring(lastDot + 1);
			if (_supportedObjectNames.indexOf(objectName) !== -1) {
				results.nodeName = results.nodeName.substring(0, lastDot);
				results.objectName = objectName;
			}
		}
		if (results.propertyName === null || results.propertyName.length === 0) throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: " + trackName);
		return results;
	}
	/**
	* Searches for a node in the hierarchy of the given root object by the given
	* node name.
	*
	* @static
	* @param {Object} root - The root object.
	* @param {string|number} nodeName - The name of the node.
	* @return {?Object} The found node. Returns `null` if no object was found.
	*/
	static findNode(root, nodeName) {
		if (nodeName === void 0 || nodeName === "" || nodeName === "." || nodeName === -1 || nodeName === root.name || nodeName === root.uuid) return root;
		if (root.skeleton) {
			const bone = root.skeleton.getBoneByName(nodeName);
			if (bone !== void 0) return bone;
		}
		if (root.children) {
			const searchNodeSubtree = function(children) {
				for (let i = 0; i < children.length; i++) {
					const childNode = children[i];
					if (childNode.name === nodeName || childNode.uuid === nodeName) return childNode;
					const result = searchNodeSubtree(childNode.children);
					if (result) return result;
				}
				return null;
			};
			const subTreeNode = searchNodeSubtree(root.children);
			if (subTreeNode) return subTreeNode;
		}
		return null;
	}
	_getValue_unavailable() {}
	_setValue_unavailable() {}
	_getValue_direct(buffer, offset) {
		buffer[offset] = this.targetObject[this.propertyName];
	}
	_getValue_array(buffer, offset) {
		const source = this.resolvedProperty;
		for (let i = 0, n = source.length; i !== n; ++i) buffer[offset++] = source[i];
	}
	_getValue_arrayElement(buffer, offset) {
		buffer[offset] = this.resolvedProperty[this.propertyIndex];
	}
	_getValue_toArray(buffer, offset) {
		this.resolvedProperty.toArray(buffer, offset);
	}
	_setValue_direct(buffer, offset) {
		this.targetObject[this.propertyName] = buffer[offset];
	}
	_setValue_direct_setNeedsUpdate(buffer, offset) {
		this.targetObject[this.propertyName] = buffer[offset];
		this.targetObject.needsUpdate = true;
	}
	_setValue_direct_setMatrixWorldNeedsUpdate(buffer, offset) {
		this.targetObject[this.propertyName] = buffer[offset];
		this.targetObject.matrixWorldNeedsUpdate = true;
	}
	_setValue_array(buffer, offset) {
		const dest = this.resolvedProperty;
		for (let i = 0, n = dest.length; i !== n; ++i) dest[i] = buffer[offset++];
	}
	_setValue_array_setNeedsUpdate(buffer, offset) {
		const dest = this.resolvedProperty;
		for (let i = 0, n = dest.length; i !== n; ++i) dest[i] = buffer[offset++];
		this.targetObject.needsUpdate = true;
	}
	_setValue_array_setMatrixWorldNeedsUpdate(buffer, offset) {
		const dest = this.resolvedProperty;
		for (let i = 0, n = dest.length; i !== n; ++i) dest[i] = buffer[offset++];
		this.targetObject.matrixWorldNeedsUpdate = true;
	}
	_setValue_arrayElement(buffer, offset) {
		this.resolvedProperty[this.propertyIndex] = buffer[offset];
	}
	_setValue_arrayElement_setNeedsUpdate(buffer, offset) {
		this.resolvedProperty[this.propertyIndex] = buffer[offset];
		this.targetObject.needsUpdate = true;
	}
	_setValue_arrayElement_setMatrixWorldNeedsUpdate(buffer, offset) {
		this.resolvedProperty[this.propertyIndex] = buffer[offset];
		this.targetObject.matrixWorldNeedsUpdate = true;
	}
	_setValue_fromArray(buffer, offset) {
		this.resolvedProperty.fromArray(buffer, offset);
	}
	_setValue_fromArray_setNeedsUpdate(buffer, offset) {
		this.resolvedProperty.fromArray(buffer, offset);
		this.targetObject.needsUpdate = true;
	}
	_setValue_fromArray_setMatrixWorldNeedsUpdate(buffer, offset) {
		this.resolvedProperty.fromArray(buffer, offset);
		this.targetObject.matrixWorldNeedsUpdate = true;
	}
	_getValue_unbound(targetArray, offset) {
		this.bind();
		this.getValue(targetArray, offset);
	}
	_setValue_unbound(sourceArray, offset) {
		this.bind();
		this.setValue(sourceArray, offset);
	}
	/**
	* Creates a getter / setter pair for the property tracked by this binding.
	*/
	bind() {
		let targetObject = this.node;
		const parsedPath = this.parsedPath;
		const objectName = parsedPath.objectName;
		const propertyName = parsedPath.propertyName;
		let propertyIndex = parsedPath.propertyIndex;
		if (!targetObject) {
			targetObject = PropertyBinding.findNode(this.rootNode, parsedPath.nodeName);
			this.node = targetObject;
		}
		this.getValue = this._getValue_unavailable;
		this.setValue = this._setValue_unavailable;
		if (!targetObject) {
			warn("PropertyBinding: No target node found for track: " + this.path + ".");
			return;
		}
		if (objectName) {
			let objectIndex = parsedPath.objectIndex;
			switch (objectName) {
				case "materials":
					if (!targetObject.material) {
						error("PropertyBinding: Can not bind to material as node does not have a material.", this);
						return;
					}
					if (!targetObject.material.materials) {
						error("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.", this);
						return;
					}
					targetObject = targetObject.material.materials;
					break;
				case "bones":
					if (!targetObject.skeleton) {
						error("PropertyBinding: Can not bind to bones as node does not have a skeleton.", this);
						return;
					}
					targetObject = targetObject.skeleton.bones;
					for (let i = 0; i < targetObject.length; i++) if (targetObject[i].name === objectIndex) {
						objectIndex = i;
						break;
					}
					break;
				case "map":
					if ("map" in targetObject) {
						targetObject = targetObject.map;
						break;
					}
					if (!targetObject.material) {
						error("PropertyBinding: Can not bind to material as node does not have a material.", this);
						return;
					}
					if (!targetObject.material.map) {
						error("PropertyBinding: Can not bind to material.map as node.material does not have a map.", this);
						return;
					}
					targetObject = targetObject.material.map;
					break;
				default:
					if (targetObject[objectName] === void 0) {
						error("PropertyBinding: Can not bind to objectName of node undefined.", this);
						return;
					}
					targetObject = targetObject[objectName];
			}
			if (objectIndex !== void 0) {
				if (targetObject[objectIndex] === void 0) {
					error("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.", this, targetObject);
					return;
				}
				targetObject = targetObject[objectIndex];
			}
		}
		const nodeProperty = targetObject[propertyName];
		if (nodeProperty === void 0) {
			error("PropertyBinding: Trying to update property for track: " + parsedPath.nodeName + "." + propertyName + " but it wasn't found.", targetObject);
			return;
		}
		let versioning = this.Versioning.None;
		this.targetObject = targetObject;
		if (targetObject.isMaterial === true) versioning = this.Versioning.NeedsUpdate;
		else if (targetObject.isObject3D === true) versioning = this.Versioning.MatrixWorldNeedsUpdate;
		let bindingType = this.BindingType.Direct;
		if (propertyIndex !== void 0) {
			if (propertyName === "morphTargetInfluences") {
				if (!targetObject.geometry) {
					error("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.", this);
					return;
				}
				if (!targetObject.geometry.morphAttributes) {
					error("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.", this);
					return;
				}
				if (targetObject.morphTargetDictionary[propertyIndex] !== void 0) propertyIndex = targetObject.morphTargetDictionary[propertyIndex];
			}
			bindingType = this.BindingType.ArrayElement;
			this.resolvedProperty = nodeProperty;
			this.propertyIndex = propertyIndex;
		} else if (nodeProperty.fromArray !== void 0 && nodeProperty.toArray !== void 0) {
			bindingType = this.BindingType.HasFromToArray;
			this.resolvedProperty = nodeProperty;
		} else if (Array.isArray(nodeProperty)) {
			bindingType = this.BindingType.EntireArray;
			this.resolvedProperty = nodeProperty;
		} else this.propertyName = propertyName;
		this.getValue = this.GetterByBindingType[bindingType];
		this.setValue = this.SetterByBindingTypeAndVersioning[bindingType][versioning];
	}
	/**
	* Unbinds the property.
	*/
	unbind() {
		this.node = null;
		this.getValue = this._getValue_unbound;
		this.setValue = this._setValue_unbound;
	}
};
PropertyBinding.Composite = Composite;
PropertyBinding.prototype.BindingType = {
	Direct: 0,
	EntireArray: 1,
	ArrayElement: 2,
	HasFromToArray: 3
};
PropertyBinding.prototype.Versioning = {
	None: 0,
	NeedsUpdate: 1,
	MatrixWorldNeedsUpdate: 2
};
PropertyBinding.prototype.GetterByBindingType = [
	PropertyBinding.prototype._getValue_direct,
	PropertyBinding.prototype._getValue_array,
	PropertyBinding.prototype._getValue_arrayElement,
	PropertyBinding.prototype._getValue_toArray
];
PropertyBinding.prototype.SetterByBindingTypeAndVersioning = [
	[
		PropertyBinding.prototype._setValue_direct,
		PropertyBinding.prototype._setValue_direct_setNeedsUpdate,
		PropertyBinding.prototype._setValue_direct_setMatrixWorldNeedsUpdate
	],
	[
		PropertyBinding.prototype._setValue_array,
		PropertyBinding.prototype._setValue_array_setNeedsUpdate,
		PropertyBinding.prototype._setValue_array_setMatrixWorldNeedsUpdate
	],
	[
		PropertyBinding.prototype._setValue_arrayElement,
		PropertyBinding.prototype._setValue_arrayElement_setNeedsUpdate,
		PropertyBinding.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate
	],
	[
		PropertyBinding.prototype._setValue_fromArray,
		PropertyBinding.prototype._setValue_fromArray_setNeedsUpdate,
		PropertyBinding.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate
	]
];
/**
* Represents a 2x2 matrix.
*
* A Note on Row-Major and Column-Major Ordering:
*
* The constructor and {@link Matrix2#set} method take arguments in
* [row-major](https://en.wikipedia.org/wiki/Row-_and_column-major_order#Column-major_order)
* order, while internally they are stored in the {@link Matrix2#elements} array in column-major order.
* This means that calling:
* ```js
* const m = new THREE.Matrix2();
* m.set( 11, 12,
*        21, 22 );
* ```
* will result in the elements array containing:
* ```js
* m.elements = [ 11, 21,
*                12, 22 ];
* ```
* and internally all calculations are performed using column-major ordering.
* However, as the actual ordering makes no difference mathematically and
* most people are used to thinking about matrices in row-major order, the
* three.js documentation shows matrices in row-major order. Just bear in
* mind that if you are reading the source code, you'll have to take the
* transpose of any matrices outlined here to make sense of the calculations.
*/
var Matrix2 = class {
	static {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.prototype.isMatrix2 = true;
	}
	/**
	* Constructs a new 2x2 matrix. The arguments are supposed to be
	* in row-major order. If no arguments are provided, the constructor
	* initializes the matrix as an identity matrix.
	*
	* @param {number} [n11] - 1-1 matrix element.
	* @param {number} [n12] - 1-2 matrix element.
	* @param {number} [n21] - 2-1 matrix element.
	* @param {number} [n22] - 2-2 matrix element.
	*/
	constructor(n11, n12, n21, n22) {
		/**
		* A column-major list of matrix values.
		*
		* @type {Array<number>}
		*/
		this.elements = [
			1,
			0,
			0,
			1
		];
		if (n11 !== void 0) this.set(n11, n12, n21, n22);
	}
	/**
	* Sets this matrix to the 2x2 identity matrix.
	*
	* @return {Matrix2} A reference to this matrix.
	*/
	identity() {
		this.set(1, 0, 0, 1);
		return this;
	}
	/**
	* Sets the elements of the matrix from the given array.
	*
	* @param {Array<number>} array - The matrix elements in column-major order.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Matrix2} A reference to this matrix.
	*/
	fromArray(array, offset = 0) {
		for (let i = 0; i < 4; i++) this.elements[i] = array[i + offset];
		return this;
	}
	/**
	* Sets the elements of the matrix.The arguments are supposed to be
	* in row-major order.
	*
	* @param {number} n11 - 1-1 matrix element.
	* @param {number} n12 - 1-2 matrix element.
	* @param {number} n21 - 2-1 matrix element.
	* @param {number} n22 - 2-2 matrix element.
	* @return {Matrix2} A reference to this matrix.
	*/
	set(n11, n12, n21, n22) {
		const te = this.elements;
		te[0] = n11;
		te[2] = n12;
		te[1] = n21;
		te[3] = n22;
		return this;
	}
};
if (typeof __THREE_DEVTOOLS__ !== "undefined") __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register", { detail: { revision: "187" } }));
if (typeof window !== "undefined") {
	if (window.__THREE__) warn("WARNING: Multiple instances of Three.js being imported.");
	else window.__THREE__ = "187";
}
// src/career/road.ts
const wrap = (v, L) => (v % L + L) % L;
const G = 9.81;
const spec = (lat, brake, drive, power, top, length, width, wheelbase) => ({
	lat,
	brake,
	drive,
	power,
	drag: (power / top - .15) / (top * top),
	length,
	width,
	wheelbase
});
const specs = [
	spec([
		18.5,
		0,
		19
	], [
		11.5,
		0,
		12
	], 6.6, 178, 37, 1.95, 1.36, 1.05),
	spec([
		15,
		.0021,
		26
	], [
		13,
		.0019,
		24
	], 7.4, 235, 68, 4.7, 1.8, 2.75),
	spec([
		16.5,
		.0042,
		36
	], [
		15.5,
		.0038,
		36
	], 9.4, 430, 82, 4.95, 1.9, 2.88),
	spec([
		17,
		.005,
		42
	], [
		17,
		.0045,
		43
	], 10.8, 590, 90, 5.2, 1.9, 3.13),
	spec([
		18.5,
		.0057,
		50
	], [
		19.5,
		.0054,
		52
	], 12.4, 760, 89, 5.3, 1.9, 3.4)
];
const limit = (k, v) => Math.min(k[2], k[0] + k[1] * v * v);
var Road = class {
	id;
	path = [];
	yaw = [];
	/** curvature of the centreline, positive to the right */
	curve = [];
	/** slope along the lap and its rate of change (crests negative) */
	grade = [];
	crest = [];
	/** barrier distance from the centreline, left and right */
	wall;
	/** racing line: offset from the centreline and its curvature */
	line;
	lineCurve;
	n;
	L;
	step;
	w;
	kart;
	street;
	trap;
	/** pit lane beside the start straight, metres before and after the line */
	pitIn;
	pitOut;
	constructor(id, routes) {
		this.id = id;
		const course = courses[id] ?? { climb: [[0, 0], [.5, 2]] };
		this.kart = !!course.corners;
		this.street = streets.has(id);
		this.w = course.width ?? (this.kart ? 4 : 6.2);
		this.trap = course.trap ?? 0;
		const pts = (course.corners ? trace(course.corners, 1) : routes[id].points).map(([x, z]) => new Vector3(x, 0, z)).filter((p, i, a) => !i || p.distanceTo(a[i - 1]) > .2);
		if (pts[0].distanceTo(pts[pts.length - 1]) < .2) pts.pop();
		const spline = this.kart ? null : new CatmullRomCurve3(pts, true, "centripetal");
		const lengths = (a) => a.reduce((sum, p, i) => sum + p.distanceTo(a[(i + 1) % a.length]), 0);
		if (spline) spline.arcLengthDivisions = 4e3;
		const raw = spline ? spline.getLength() : lengths(pts);
		this.L = spline ? routes[id].length : raw;
		this.n = Math.round(this.L / (this.kart ? 1.5 : 3));
		let path = [];
		if (spline) for (let i = 0; i < this.n; i++) path.push(spline.getPointAt(i / this.n).multiplyScalar(this.L / raw));
		else path = resample(pts, this.n);
		for (let k = 0; k < (this.kart ? 6 : 4); k++) path = path.map((p, i, a) => p.clone().multiplyScalar(.5).addScaledVector(a[wrap(i - 1, this.n)], .25).addScaledVector(a[(i + 1) % this.n], .25));
		path = resample(path, this.n);
		if (this.street) path = resample(this.part(path), this.n);
		this.L = lengths(path);
		this.step = this.L / this.n;
		this.path = path;
		const n = this.n;
		for (let i = 0; i < n; i++) {
			const d = path[(i + 1) % n].clone().sub(path[wrap(i - 1, n)]);
			this.yaw.push(Math.atan2(d.z, d.x));
		}
		const reach = this.kart ? 1 : 2;
		for (let i = 0; i < n; i++) {
			const d = this.yaw[(i + reach) % n] - this.yaw[wrap(i - reach, n)];
			this.curve.push(Math.atan2(Math.sin(d), Math.cos(d)) / (2 * reach * this.step));
		}
		this.pitIn = this.kart ? 58 : Math.min(150, this.straightBack() - 15);
		this.pitOut = this.kart ? 44 : Math.min(120, this.straightAhead() - 25);
		this.elevate(course.climb);
		this.wall = this.barriers(course.runoff ?? (this.kart ? 7 : 14));
		this.line = this.optimise();
		this.lineCurve = this.curvatureOf(this.line);
	}
	/** Streets that double back beside themselves on a hillside: ease the two levels apart to fit a wall between them. */
	part(path) {
		const n = path.length, need = 2 * (this.w + 1.5) + 2.6, apart = Math.round(90 / (this.L / n));
		for (let round = 0; round < 14; round++) {
			let mx = new Float64Array(n), mz = new Float64Array(n), any = false;
			for (let i = 0; i < n; i++) for (let k = apart; k <= n - apart; k++) {
				const p = path[i], q = path[(i + k) % n], dx = p.x - q.x, dz = p.z - q.z;
				if (dx > need || dx < -need || dz > need || dz < -need) continue;
				const d = Math.sqrt(dx * dx + dz * dz);
				if (d >= need || d < .01) continue;
				const push = (need - d) * .5 / d;
				if (d * push > Math.hypot(mx[i], mz[i])) {
					mx[i] = dx * push;
					mz[i] = dz * push;
					any = true;
				}
			}
			if (!any) break;
			for (let s = 0; s < 10; s++) {
				const ease = (a) => a.map((v, i) => v * .5 + (a[wrap(i - 1, n)] + a[(i + 1) % n]) * .25);
				mx = ease(mx);
				mz = ease(mz);
			}
			path = path.map((p, i) => new Vector3(p.x + mx[i], 0, p.z + mz[i]));
		}
		return path;
	}
	straightAhead() {
		let i = 0;
		while (i < this.n / 3 && Math.abs(this.curve[i]) < .003) i++;
		return Math.max(70, i * this.step);
	}
	straightBack() {
		let i = 0;
		while (i < this.n / 3 && Math.abs(this.curve[this.n - 1 - i]) < .003) i++;
		return Math.max(80, i * this.step);
	}
	elevate(climb) {
		const n = this.n, h = new Float64Array(n);
		for (let i = 0; i < n; i++) h[i] = profile(climb, i / n);
		for (const [i, j] of this.crossings()) {
			const need = 7.4 - (h[j] - h[i]);
			if (need <= 0) continue;
			const span = 170 / this.step;
			for (let k = -span * 2; k <= span * 2; k++) {
				const g = Math.exp(-((k / span) ** 2) * 2.2) * need;
				h[wrap(Math.round(j + k), n)] += g * .6;
				h[wrap(Math.round(i + k), n)] -= g * .4;
			}
		}
		const flat = (this.kart ? 60 : 105) / this.step, ease = (this.kart ? 40 : 125) / this.step;
		for (let i = 0; i < n; i++) {
			const d = Math.min(i, n - i);
			const f = MathUtils.smoothstep(d, flat, flat + ease);
			h[i] *= f;
		}
		let a = h;
		for (let k = 0; k < (this.kart ? 30 : 24); k++) a = a.map((v, i) => v * .5 + (a[wrap(i - 1, n)] + a[(i + 1) % n]) * .25);
		for (let i = 0; i < n; i++) this.path[i].y = a[i];
		for (let i = 0; i < n; i++) this.grade.push((a[(i + 1) % n] - a[wrap(i - 1, n)]) / (2 * this.step));
		for (let i = 0; i < n; i++) this.crest.push((this.grade[(i + 2) % n] - this.grade[wrap(i - 2, n)]) / (4 * this.step));
	}
	crossings() {
		const out = [], n = this.n, p = this.path;
		if (this.kart) return out;
		const gap = Math.round(150 / this.step);
		for (let i = 0; i < n; i++) for (let j = i + gap; j < Math.min(n, i + n - gap); j++) {
			const a = p[i], b = p[(i + 1) % n], c = p[j], d = p[(j + 1) % n];
			if (Math.abs(a.x - c.x) > 7 || Math.abs(a.z - c.z) > 7) continue;
			const side = (o, u, v) => (u.x - o.x) * (v.z - o.z) - (u.z - o.z) * (v.x - o.x);
			if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) out.push([i, j]);
		}
		return out;
	}
	/** Barrier distance per side: open runoff, squeezed where another piece of road is close. */
	barriers(runoff) {
		const n = this.n, w = this.w;
		const make = (side) => {
			const d = new Float32Array(n);
			for (let i = 0; i < n; i++) {
				const outside = Math.sign(this.curve[i]) === -side && Math.abs(this.curve[i]) > .002;
				let free = this.street ? outside ? 3.2 : 1.5 : runoff * (outside ? 1.25 : .8);
				const p = this.path[i], a = this.yaw[i], nx = -Math.sin(a) * side, nz = Math.cos(a) * side;
				const reach = (w + free) * 2 + 4;
				for (let k = 6; k < n - 6; k++) {
					const q = this.path[(i + k) % n], dx = q.x - p.x, dz = q.z - p.z;
					if (Math.abs(dx) > reach || Math.abs(dz) > reach || !this.street && Math.abs(q.y - p.y) > 4.5) continue;
					const across = dx * nx + dz * nz, dist = Math.hypot(dx, dz);
					if (across > dist * .62) free = Math.min(free, dist / 2 - w - (Math.abs(q.y - p.y) > 2 && this.street ? 1.1 : .35));
				}
				d[i] = free;
			}
			const near = this.kart ? 3.9 : 4;
			for (let i = 0; i < n; i++) {
				const s = i * this.step;
				if (s < this.pitOut || s > this.L - this.pitIn) d[i] = near;
			}
			let e = d.slice();
			const slope = .2 * this.step;
			for (let k = 0; k < 2; k++) {
				for (let i = 0; i < n; i++) e[i] = Math.min(e[i], e[wrap(i - 1, n)] + slope);
				for (let i = n - 1; i >= 0; i--) e[i] = Math.min(e[i], e[(i + 1) % n] + slope);
			}
			for (let k = 0; k < 4; k++) e = e.map((v, i) => Math.min(v, v * .5 + (e[wrap(i - 1, n)] + e[(i + 1) % n]) * .25));
			return e.map((v) => w + Math.max(1.3, v));
		};
		return [make(-1), make(1)];
	}
	/**
	* Racing line after Remi Coulom's K1999: move every point across the road until its curvature is the average
	* of its neighbours', from a coarse spacing down to a fine one.
	*/
	optimise() {
		const n = this.n, room = this.w - (this.kart ? .62 : 1.05);
		const nx = this.yaw.map((a) => -Math.sin(a)), nz = this.yaw.map((a) => Math.cos(a));
		const t = new Float32Array(n), x = new Float64Array(n), z = new Float64Array(n);
		const set = (i, v) => {
			t[i] = v;
			x[i] = this.path[i].x + nx[i] * v;
			z[i] = this.path[i].z + nz[i] * v;
		};
		for (let i = 0; i < n; i++) set(i, 0);
		const bend = (a, px, pz, b) => {
			const x1 = x[b] - px, z1 = z[b] - pz, x2 = x[a] - px, z2 = z[a] - pz, x3 = x[b] - x[a], z3 = z[b] - z[a];
			const m = Math.sqrt((x1 * x1 + z1 * z1) * (x2 * x2 + z2 * z2) * (x3 * x3 + z3 * z3));
			return m > 1e-9 ? 2 * (x1 * z2 - x2 * z1) / m : 0;
		};
		const adjust = (a, i, b, want) => {
			const dx = x[b] - x[a], dz = z[b] - z[a];
			const den = dz * nx[i] - dx * nz[i];
			if (Math.abs(den) < 1e-9) return;
			const flat = -(dz * (this.path[i].x - x[a]) - dx * (this.path[i].z - z[a])) / den;
			const base = Math.max(-room * 1.4, Math.min(room * 1.4, flat));
			set(i, base);
			const e = .001, d = bend(a, x[i] + nx[i] * e, z[i] + nz[i] * e, b);
			if (Math.abs(d) > 1e-9) set(i, Math.max(-room, Math.min(room, base + e / d * want)));
			else set(i, Math.max(-room, Math.min(room, base)));
		};
		for (let size = 64; size >= 1; size = size >> 1) {
			const m = Math.floor(n / size);
			const at = (k) => (k % m + m) % m * size;
			for (let pass = Math.round(70 * Math.sqrt(size)); pass > 0; pass--) for (let k = 0; k < m; k++) {
				const i = at(k), a = at(k - 1), b = at(k + 1);
				const before = bend(at(k - 2), x[a], z[a], i), after = bend(i, x[b], z[b], at(k + 2));
				const la = wrap(i - a, n), lb = wrap(b - i, n);
				adjust(a, i, b, (lb * before + la * after) / (la + lb));
			}
			if (size === 1) break;
			for (let k = 0; k < m; k++) {
				const a = at(k), b = at(k + 1), span = wrap(b - a, n) || n;
				const r0 = bend(at(k - 1), x[a], z[a], b), r1 = bend(a, x[b], z[b], at(k + 2));
				for (let j = span - 1; j > 0; j--) adjust(a, (a + j) % n, b, (j * r1 + (span - j) * r0) / span);
			}
		}
		let out = t;
		for (let k = 0; k < 3; k++) out = out.map((v, i) => v * .5 + (out[wrap(i - 1, n)] + out[(i + 1) % n]) * .25);
		return out;
	}
	/** Curvature of a path at the given offsets, positive to the right. */
	curvatureOf(offset) {
		const n = this.n, out = new Float32Array(n), reach = this.kart ? 2 : 2;
		const px = new Float64Array(n), pz = new Float64Array(n);
		for (let i = 0; i < n; i++) {
			px[i] = this.path[i].x - Math.sin(this.yaw[i]) * offset[i];
			pz[i] = this.path[i].z + Math.cos(this.yaw[i]) * offset[i];
		}
		for (let i = 0; i < n; i++) {
			const a = wrap(i - reach, n), b = (i + reach) % n;
			const ax = px[i] - px[a], az = pz[i] - pz[a], bx = px[b] - px[i], bz = pz[b] - pz[i];
			out[i] = Math.atan2(ax * bz - az * bx, ax * bx + az * bz) / (.5 * (Math.hypot(ax, az) + Math.hypot(bx, bz)));
		}
		return out;
	}
	/** Normal load factor at speed: lighter over crests, heavier in dips. */
	load(i, v) {
		return MathUtils.clamp(1 + this.crest[i] * v * v / G, .55, 1.5);
	}
	/** Fastest speed at every sample along a path, braking for what is ahead. */
	speeds(car, curvature, grip, top) {
		const n = this.n, v = new Float32Array(n);
		for (let i = 0; i < n; i++) {
			const k = Math.abs(curvature[i]);
			let u = top;
			for (let j = 0; j < 5; j++) u = Math.min(top, Math.sqrt(limit(car.lat, u) * grip * this.load(i, u) / Math.max(1e-5, k)));
			v[i] = u;
		}
		for (let pass = 0; pass < 2; pass++) for (let i = n - 1; i >= 0; i--) {
			const next = v[(i + 1) % n];
			const used = Math.min(1, Math.abs(curvature[i]) * next * next / (limit(car.lat, next) * grip));
			const slow = limit(car.brake, next) * grip * Math.sqrt(Math.max(.06, 1 - used * used)) * .93 + G * this.grade[i];
			v[i] = Math.min(v[i], Math.sqrt(next * next + 2 * Math.max(1, slow) * this.step));
		}
		return v;
	}
	/** Traction left while cornering, and the speed that cornering scrubs off. */
	effort(car, curve, v, grip) {
		const lat = limit(car.lat, v) * grip, used = Math.min(1, Math.abs(curve) * v * v / lat);
		return {
			used,
			drive: car.drive * grip * Math.sqrt(Math.max(.12, 1 - used * used * .88)),
			scrub: .055 * lat * used * used
		};
	}
	/** Lap time of a car that follows a speed profile as well as its engine allows. */
	lapTime(car, profile, power = 1, drag = 1, scale = 1, grip = 1) {
		let v = profile[0] * scale, time = 0;
		for (let lap = 0; lap < 2; lap++) {
			time = 0;
			for (let i = 0; i < this.n; i++) {
				const dist = this.step * Math.max(.4, 1 - this.line[i] * this.curve[i]);
				const { drive, scrub } = this.effort(car, this.lineCurve[i], v, grip);
				const a = Math.min(drive, car.power * power / Math.max(4, v)) - car.drag * drag * v * v - .15 - scrub - G * this.grade[i];
				const u = Math.min(profile[(i + 1) % this.n] * scale, Math.sqrt(Math.max(4, v * v + 2 * a * dist)));
				time += 2 * dist / (u + v);
				v = u;
			}
		}
		return time;
	}
	/** Straights long enough for the wings to open. */
	zones(profile) {
		const n = this.n, open = new Uint8Array(n);
		for (let i = 0; i < n; i++) open[i] = Math.abs(this.lineCurve[i]) * profile[i] ** 2 < 9 && profile[(i + 1) % n] > profile[i] - .25 ? 1 : 0;
		const out = [];
		const start = open.indexOf(0);
		if (start < 0) return out;
		for (let k = 0, run = 0; k <= n; k++) {
			const i = (start + k) % n;
			if (open[i] && k < n) run++;
			else {
				const length = run * this.step;
				if (length > 330) out.push({
					from: wrap((i - run) * this.step + 30, this.L),
					length: length - 45
				});
				run = 0;
			}
		}
		return out.sort((a, b) => b.length - a.length).slice(0, 5);
	}
	/** Corners in lap order: apex, direction and where braking starts. */
	bends(profile) {
		const n = this.n, out = [], k = this.lineCurve;
		const floor = this.kart ? .014 : .0034;
		for (let i = 0; i < n; i++) {
			const a = Math.abs(k[i]);
			if (a < floor) continue;
			let peak = true;
			const reach = Math.round((this.kart ? 9 : 24) / this.step);
			for (let j = 1; j <= reach && peak; j++) {
				const p = wrap(i - j, n), q = (i + j) % n;
				if (Math.sign(k[p]) === Math.sign(k[i]) && Math.abs(k[p]) > a) peak = false;
				if (Math.sign(k[q]) === Math.sign(k[i]) && Math.abs(k[q]) >= a) peak = false;
			}
			if (!peak) continue;
			let e = i;
			for (let j = 0; j < n / 4 && profile[wrap(e - 1, n)] > profile[e]; j++) e = wrap(e - 1, n);
			out.push({
				s: i * this.step,
				dir: Math.sign(k[i]),
				speed: profile[i],
				entry: e * this.step
			});
		}
		return out;
	}
	index(s) {
		return Math.floor(wrap(s, this.L) / this.step) % this.n;
	}
	/** Interpolate a per-sample array at a distance. */
	sample(a, s) {
		const i = this.index(s), f = wrap(s, this.L) / this.step - i;
		return a[i] + (a[(i + 1) % this.n] - a[i]) * f;
	}
	inPits(s) {
		const d = wrap(s, this.L);
		return d < this.pitOut || d > this.L - this.pitIn;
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
function resample(pts, n) {
	const m = pts.length, acc = [0];
	for (let i = 0; i < m; i++) acc.push(acc[i] + pts[i].distanceTo(pts[(i + 1) % m]));
	const out = [];
	for (let i = 0, j = 0; i < n; i++) {
		const d = acc[m] * i / n;
		while (acc[j + 1] < d) j++;
		out.push(pts[j].clone().lerp(pts[(j + 1) % m], (d - acc[j]) / Math.max(1e-6, acc[j + 1] - acc[j])));
	}
	return out;
}
// src/career/facts.ts
/** Official corner counts; the kart tracks are measured. */
const corners = {
	"au-1953": 14,
	"cn-2004": 16,
	"jp-1962": 18,
	"bh-2002": 15,
	"sa-2021": 27,
	"us-2022": 19,
	"ca-1978": 14,
	"mc-1929": 19,
	"es-1991": 14,
	"at-1969": 10,
	"gb-1948": 18,
	"be-1925": 19,
	"hu-1986": 14,
	"nl-1948": 14,
	"it-1922": 11,
	"es-2026": 22,
	"az-2016": 20,
	"sg-2008": 19,
	"us-2012": 20,
	"mx-1962": 17,
	"br-1940": 15,
	"us-2023": 17,
	"qa-2004": 16,
	"ae-2009": 16,
	"it-1914": 15,
	"de-1932": 17,
	"it-1953": 19
};
const known = /* @__PURE__ */ new WeakMap();
/** Numbers for the menus, measured from the course itself. */
function trackFacts(road) {
	const before = known.get(road);
	if (before) return before;
	const car = specs[road.kart ? 0 : 4], ideal = road.speeds(car, road.lineCurve, 1, road.kart ? 40 : 100);
	const bends = road.bends(ideal), y = road.path.map((p) => p.y), top = Math.max(...ideal);
	const slow = bends.filter((b) => b.speed < top * .42).length, fast = bends.filter((b) => b.speed > top * .68).length;
	const character = road.street ? "Street circuit" : slow > fast * 1.6 ? "Technical" : fast > slow * 1.3 ? "High speed" : "Balanced";
	const facts = {
		km: road.L / 1e3,
		corners: corners[road.id] ?? bends.length,
		climb: Math.round(Math.max(...y) - Math.min(...y)),
		topSpeed: Math.round(top * 3.6),
		character
	};
	known.set(road, facts);
	return facts;
}
// src/career/hub/icons.ts
/** Line and solid icons for the statistics page and the top bar. All drawn on a 72 x 72 sheet. */
const squares = (x, y, cols, rows, s) => {
	let d = "";
	for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) if ((r + k) % 2 === 0) d += `M${x + k * s} ${y + r * s}h${s}v${s}h-${s}z`;
	return d;
};
const flag = `<path d="M0 0h4v58H0z"/><path fill="none" stroke="url(#h-metal)" stroke-width="2" d="M5 3h34v23H5z"/><path d="${squares(6, 4, 4, 3, 8)}"/>`;
const wheel = (x, y) => `<rect x="${x}" y="${y}" width="7" height="13" rx="1.5"/>`;
const art = {
	driverTitle: "<path fill-rule=\"evenodd\" d=\"M8 3h56l-4 17-46 3zM36 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z\"/><path d=\"M16 27l41-3-2 7-36 5zM20 40l33-5-2 7-28 5zM24 51l25-5-2 5-21 4z\"/><path d=\"M28 58l16-3 5 14H22z\"/>",
	teamTitle: "<path d=\"M8 3h56v7H8zM17 13h38l-3 9H20z\"/><path d=\"M22 25h12v10H24zM38 25h12l-2 10H38zM25 38h9v9h-8zM38 38h9l-1 9h-8zM27 50h18l5 19H22z\"/>",
	pole: `<g transform="translate(9 6)"><path d="M0 0h4.5v62H0z"/><path fill="none" stroke="url(#h-metal)" stroke-width="2" d="M6 5h48v32H6z"/><path d="${squares(6, 5, 6, 4, 8)}"/></g>`,
	star: "<path d=\"M36 5l7.9 21.6 23 .9-18 14.300 6.200 22.200L36 51.200 16.900 64l6.200-22.200-18-14.300 23-.9z\"/>",
	wins: `<g transform="translate(4 9) rotate(-24 20 29)">${flag}</g><g transform="translate(68 9) scale(-1 1) rotate(-24 20 29)">${flag}</g>`,
	podium: "<path d=\"M3 30h20v31H3zM26 14h20v47H26zM49 40h20v21H49zM3 64h66v4H3z\"/><g fill=\"#26262b\" font-family=\"Saira Variable\" font-weight=\"800\" font-size=\"15\" text-anchor=\"middle\"><text x=\"13\" y=\"46\">2</text><text x=\"36\" y=\"31\">1</text><text x=\"59\" y=\"56\">3</text></g>",
	finish: "<path fill=\"none\" stroke=\"url(#h-metal)\" stroke-width=\"4\" d=\"M6 3v63h63M8 13c18 0 21 10 25 25s10 22 27 22\"/><path fill=\"none\" stroke=\"url(#h-metal)\" stroke-width=\"3\" stroke-dasharray=\"7 4\" d=\"M8 38h60\"/>",
	grid: `<path d="M3 5h66v20h-6V11H9v14H3z"/><path d="M33 17h6l2 14 4 5v17l-4 4v9H31v-9l-4-4V36l4-5z"/><path d="M21 21h30v3.500H21z"/>${wheel(17, 27)}${wheel(48, 27)}${wheel(16, 49)}${wheel(49, 49)}`,
	road: "<path fill=\"none\" stroke=\"url(#h-metal)\" stroke-width=\"5\" stroke-dasharray=\"10 5\" d=\"M3 22h20c12 0 12 16 0 16H15c-14 0-14 20 0 20h32\"/><path fill-rule=\"evenodd\" d=\"M54 14a15 15 0 0 0-15 15c0 11 15 29 15 29s15-18 15-29a15 15 0 0 0-15-15zm0 9a6 6 0 1 1 0 12 6 6 0 0 1 0-12z\"/>",
	watch: "<path d=\"M29 2h14v7H29zM58 11l6 6-5 5-6-6z\"/><circle cx=\"36\" cy=\"40\" r=\"27\" fill=\"none\" stroke=\"url(#h-metal)\" stroke-width=\"5\"/><path d=\"M36 21a19 19 0 1 0 19 19H36z\"/>",
	loop: "<path fill=\"none\" stroke=\"url(#h-metal)\" stroke-width=\"6\" d=\"M24 61A26 26 0 1 1 61 36\"/><path d=\"M48 34h24L60 51z\"/>",
	pen: "<path d=\"M55 5l12 12-6 6L49 11zM46 14l12 12-37 37L9 51zM7 55l10 10L3 69z\"/>"
};
const icon = (name) => `<svg class="h-icon" viewBox="0 0 72 72" aria-hidden="true"><defs><linearGradient id="h-metal" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="50" y2="72"><stop stop-color="#a5a6ac"/><stop offset="1" stop-color="#595a61"/></linearGradient></defs><g fill="url(#h-metal)">${art[name]}</g></svg>`;
const small = (body) => `<svg class="h-mini" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${body}</svg>`;
const hex = small("<path d=\"M7 2.500h10L22.500 12 17 21.500H7L1.500 12z\"/><path d=\"M12 7.500v9M7.500 12h9\"/>");
const coin = small("<circle cx=\"12\" cy=\"12\" r=\"9.500\"/><path d=\"M15.500 9a4.200 4.200 0 1 0 0 6\"/>");
const globe = small("<circle cx=\"12\" cy=\"12\" r=\"9.500\"/><path d=\"M2.500 12h19M12 2.500c-7 6-7 13 0 19M12 2.500c7 6 7 13 0 19\"/>");
const chevrons = (n) => `<svg class="h-ups" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${[
	17,
	11.5,
	6
].slice(0, n).map((y) => `<path d="M2 ${y}l6-5 6 5"/>`).join("")}</svg>`;
/** The arrow trio above the big outlined titles. */
const arrows = "<svg class=\"h-arrows\" viewBox=\"0 0 176 52\" aria-hidden=\"true\"><path fill=\"none\" stroke=\"#ffffff80\" stroke-width=\"2\" d=\"M2 8h14l15 18-15 18H2l0-8 8-10-8-10zM70 1h20l19 25-19 25H70V40l10-14-10-14zM146 8h14l15 18-15 18h-14l0-8 8-10-8-10z\"/><path fill=\"#fff\" d=\"M6 12h9l11 14-11 14H6l0-3 9-11-9-11zM74 6h14l15 20-15 20H74v-4l12-16-12-16z\"/><path stroke=\"#fff\" stroke-width=\"3\" d=\"M44 26h19\"/><path stroke=\"#ffffff90\" stroke-width=\"3\" stroke-dasharray=\"4 2\" d=\"M116 26h22\"/></svg>";
// src/career/hub/util.ts
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\"", "&quot;").replaceAll("'", "&#39;");
const fmt = (n) => n.toLocaleString("en-US");
const plus = (n) => (n > 0 ? "+" : "") + fmt(n);
const btn = (action, label, cls = "", disabled = false) => `<button type="button" data-do="${action}" class="${cls}" ${disabled ? "disabled" : ""}>${label}</button>`;
const team = (i, tier) => `<span class="h-team" style="--paint:${teamPaint(tier, i)}">${teamName(tier, i)}</span>`;
const row = (text, value) => `<div class="h-row"><span>${text}</span><b>${value}</b></div>`;
const result = (r) => r.dnf ? "DNF" : "P" + r.place;
/** A smoked-glass panel with a title strip. */
const panel = (title, body, extra = "", cls = "") => `<section class="h-panel ${cls}"><header><h3>${title}</h3>${extra}</header><div class="h-body" ${cls.includes("h-scroll") && !/<(button|input|select)/.test(body) ? "tabindex=\"0\"" : ""}>${body}</div></section>`;
const tag = (text, cls = "") => `<span class="h-tag ${cls}">${text}</span>`;
const meter = (value, cls = "") => `<i class="h-meter ${cls}"><i style="width:${clamp$1(value)}%"></i></i>`;
const roundFlag = (code) => `<span class="h-round">${flag$1(code)}</span>`;
const flagOf = (c, id) => flag$1(id === me(c) ? codeOf(c.nation) : c.guests?.[id] ? codeOf(c.guests[id].nation) : nations[c.seats[id]]);
/** Flags as they were on the day of the race. */
const flagIn = (c, r, id) => flag$1(id === r.team * 2 ? codeOf(c.nation) : nations[r.seats?.[id] ?? (id + r.tier * 3) % 22]);
/** First name as written, surname in caps, the way timing screens write it. */
function fullName(name) {
	const parts = name.trim().split(" "), last = parts.pop();
	return `${esc(parts.join(" "))} <b class="h-caps">${esc(last)}</b>`;
}
const person = (c, id) => `<span class="h-name">${flagOf(c, id)}<span>${fullName(nameOf(c, id))}</span></span>`;
/** How a driver runs against what their rating promises: first in the ratings and first in the table is the norm. */
function focus(c, id) {
	const list = gridList(c).sort((a, b) => rating(c, b).overall - rating(c, a).overall);
	return Math.round(clamp$1(80 + (c.round ? (list.indexOf(id) - order(c).indexOf(id)) * 1.6 : 0), 50, 99));
}
const focusNote = "Focus: championship place against what the driver rating predicts. 80 is as expected.";
const stats = [
	[
		"Experience",
		"Exp",
		"experience"
	],
	[
		"Racecraft",
		"Rac",
		"racecraft"
	],
	[
		"Awareness",
		"Awa",
		"awareness"
	],
	[
		"Pace",
		"Pac",
		"pace"
	]
];
/** The open part of a page in the 3D scene. index.ts fits the stage to it. */
const slot = (cls = "") => `<div class="h-slot ${cls}"></div>`;
/** One entry of a list whose page changes as soon as the entry has the focus. */
const pick = (action, label, on, cls = "") => btn(action, label, `h-item h-live ${on ? "h-selected" : ""} ${cls}`);
/** Contract objectives with a segment for every race still needed. */
const progress = (c) => contractGoals(c).map((g) => `<div class="h-goal ${g.done ? "h-met" : ""}"><span>${g.text}</span><b>${g.done ? "Met" : g.have + " / " + g.need}</b><i>${Array.from({ length: g.need }, (_, i) => `<i class="${i < g.have || g.done ? "h-lit" : ""}"></i>`).join("")}</i><small>${g.reward}</small></div>`).join("");
const options = (names, value) => names.map((n, i) => `<option value="${i}" ${value === i ? "selected" : ""}>${esc(n)}</option>`).join("");
const teams = (c) => teams$1.slice(0, count(c) / 2).map((_, i) => i);
const roads = /* @__PURE__ */ new Map();
function course(id, routes) {
	if (!roads.has(id)) roads.set(id, new Road(id, routes));
	return roads.get(id);
}
function map(road, mini = false) {
	const path = road.path, xs = path.map((p) => p.x), zs = path.map((p) => p.z);
	const x = Math.min(...xs), z = Math.min(...zs), w = Math.max(...xs) - x, h = Math.max(...zs) - z, u = Math.max(w, h) / 100;
	const points = path.filter((_, i) => !(i % Math.max(1, Math.floor(path.length / (mini ? 110 : 400)))));
	const n = points.length;
	points.push(points[0]);
	const mark = (i, d) => {
		const a = points[i], b = points[i + 1];
		return `<path fill="white" stroke="#101114" stroke-width=".55" transform="translate(${a.x} ${a.z}) rotate(${Math.atan2(b.z - a.z, b.x - a.x) * 180 / Math.PI}) scale(${u})" d="${d}"/>`;
	};
	return `<svg role="img" aria-label="Track layout" viewBox="${x - 6 * u} ${z - 6 * u} ${w + 12 * u} ${h + 12 * u}">${(mini ? ["currentColor"] : [
		"#fa6371",
		"#68bbff",
		"#ffcd56"
	]).map((color, i, list) => `<polyline fill="none" stroke="${color}" stroke-width="${mini ? 2 : 4}" vector-effect="non-scaling-stroke" stroke-linejoin="round" points="${points.slice(Math.floor(n * i / list.length), Math.floor(n * (i + 1) / list.length) + 1).map((p) => p.x + "," + p.z).join(" ")}"/>`).join("")}${mini ? "" : mark(0, "M-1 -5H1V5H-1Z") + mark(Math.floor(n * .12), "M4 0L-3 -4V4Z")}</svg>`;
}
// src/career/hub/weekend.ts
const recommended = (c) => rain(c) ? 2 : c.tier === 2 ? 1 : 0;
function weekend(c, routes, message, complete) {
	const id = venue(c), road = course(id, routes), f = trackFacts(road);
	const sprint = isSprint(c), practice = Object.keys(c.practice).length, grid = !!c.grid, left = sessionsLeft(c);
	const next = !grid ? left && !practice ? "practice" : "quali" : sprint && !c.sprinted ? "sprint" : "race";
	const goal = challenge(c), v = c.visit, r = c.rival, lead = Math.max(10, r.you, r.them);
	function step(action, name, detail, done, locked) {
		const primary = next === action;
		const status = locked ? "Locked" : done ? "Done" : primary ? c.active ? "Resume" : "Up next" : "Available";
		return btn("open:" + action, `<small>${status}</small><strong>${name}</strong><span>${detail}</span>`, "h-item h-session " + (primary ? "h-primary h-red-key " : "") + (done ? "h-over " : "") + (complete === action ? "h-finish" : ""), locked || done && action !== "practice" || action === "practice" && (grid || !left));
	}
	const pips = `<i class="h-pips">${Array.from({ length: sessionsFor(c) }, (_, i) => `<i class="${i < c.sessions ? "h-lit" : ""}"></i>`).join("")}</i>`;
	return `<div class="h-home">
  <section class="h-panel h-event">
    <div>${tag("Round " + (c.round + 1) + " of " + calendars[c.tier].length)}${sprint ? tag("Sprint", "h-alt") : ""}${rain(c) ? tag("Rain expected", "h-wet") : ""}</div>
    <h1>${flag$1(placeOf(id))}${tracks[id]}</h1>
    <div class="h-map">${map(road)}</div>
    <dl class="h-facts"><div><dd>${f.km.toFixed(2)}</dd><dt>km</dt></div><div><dd>${f.corners}</dd><dt>corners</dt></div><div><dd>${laps(c)}</dd><dt>laps</dt></div><div><dd>${count(c)}</dd><dt>drivers</dt></div></dl>
    <p class="h-bonus"><b>+${goal.bonus} cr</b> ${goal.goal}</p>
  </section>
  <div class="h-center">${slot()}${message ? `<div role="status">${esc(message)}</div>` : ""}</div>
  <aside>
    ${panel("Contract", progress(c), `<b>Target P${aim(c)}</b>`)}
    ${v ? panel(specialists[v.dept], `${v.tasks.map((k, i) => v.pick < 0 ? btn("pick:" + i, `<b>${taskText(c, k)}</b><small>${perkText[i + 1]}</small>`, "h-item h-choice", grid) : v.pick === i ? `<div class="h-choice h-taken"><b>${taskText(c, k)}</b><small>${perkText[i + 1]}</small></div>` : "").join("")}`, `<b>${departments[v.dept]}${v.pick < 0 ? ", pick one" : ""}</b>`) : panel("Development", c.jobs.length ? c.jobs.map((j) => `<div class="h-row"><span>${techById.get(j.id).name}</span><b>${Math.max(1, j.ready - c.round)} rd</b></div>`).join("") : "<p>Nothing in production.</p>", `<b>${c.jobs.length} / ${slots(c)}</b>`)}
    ${panel("Rivalry", `<div class="h-duel">${person(c, me(c))}<b>${r.you}</b><b>${r.them}</b>${person(c, r.id)}</div><i class="h-versus"><i style="width:${r.you / lead * 100}%"></i><i style="width:${r.them / lead * 100}%"></i></i>`, `<b>First to 10</b>`)}
    ${btn("tab:4", `<small>${news$1(c)[0]?.tag ?? ""}</small><b>${esc(news$1(c)[0]?.title ?? "")}</b>`, "h-item h-headline")}
  </aside>
  <div class="h-flow">
    ${step("practice", "Practice", grid ? practice ? "Finished" : "Skipped" : pips + (left ? left + (left === 1 ? " session left" : " sessions left") : "Sessions used"), !!practice || grid, false)}
    ${step("quali", "Qualifying", grid ? "Grid P" + c.grid : c.drop ? c.drop + "-place grid penalty" : "Set a lap time", grid, false)}
    ${sprint ? step("sprint", "Sprint", c.sprintNote ? esc(c.sprintNote.replace(/^Sprint: /, "")) : laps(c, true) + " laps", c.sprinted, !grid) : ""}
    ${step("race", "Race", grid ? "Start P" + c.grid : laps(c) + " laps", false, !grid || sprint && !c.sprinted)}
    ${btn("online", `<small>Other drivers</small><strong>Online racing</strong><span>${globe}Open a lobby</span>`, "h-item h-session h-online")}
  </div></div>`;
}
function dialog(c, open) {
	if (c.decision < 0) {
		const id = eventId(c), [question, ...choices] = incidents[id];
		return `${tag("Incoming call")}<h2>${question}</h2><p>${team(id === 8 ? suitor(c) : c.team, c.tier)}</p>${choices.map((s, i) => {
			const [label, detail] = s.split(" · ");
			return btn("decide:" + i, `<b>${label}</b><small>${detail}</small>`, "h-item h-choice", !i && c.cash < incidentCost(id));
		}).join("")}`;
	}
	if (open === "practice") {
		const left = sessionsLeft(c);
		return `${tag("Practice")}<h2>${left ? "Choose a programme" : "No sessions left"}</h2><p>${left} of ${sessionsFor(c)} sessions left. Each one helps the car this weekend.</p>${programmesFor(c).map((p) => {
			const grade = c.practice[p.id] ?? 0;
			return btn("run:practice:" + p.id, `<span><b>${p.name}</b><small>${p.how}</small></span><span class="h-side"><b>${weekendNotes[p.id]}</b><small>${grade ? grades[grade] : "Up to " + programmeRp(c, 3) + " RP"}</small><i class="h-pips">${[
				1,
				2,
				3
			].map((i) => `<i class="${grade >= i ? "h-lit" : ""}"></i>`).join("")}</i></span>`, "h-item h-choice h-wide", !left || grade === 3);
		}).join("")}`;
	}
	if (open === "quali") return `${tag("Qualifying")}<h2>One lap for the grid</h2><p>Research and factory work lock once the grid is set.</p>${btn("run:quali", "Start qualifying", "h-primary h-red-key") + btn("skip", "Skip and start last", "h-item")}`;
	const tyres = c.tier < 3 ? [
		0,
		1,
		2
	] : [
		0,
		3,
		1,
		4,
		2
	];
	const paint = [
		"#f0433a",
		"#f4f4f4",
		"#3a8dff",
		"#ffd23c",
		"#43c463"
	];
	return `${tag(open === "sprint" ? "Sprint" : "Race")}<h2>Starting tyres</h2><p>${rain(c) ? "Rain expected" : "Dry"}. You start P${c.grid}.</p><div class="h-tyres">${tyres.map((i) => btn("tyre:" + i, `<i style="--paint:${paint[i]}"></i><b>${[
		"Soft",
		"Hard",
		"Wet",
		"Medium",
		"Inter"
	][i]}</b>${recommended(c) === i ? "<small>Recommended</small>" : ""}`, "h-item " + (i === c.tyre ? "h-selected" : ""))).join("")}</div>${btn("run:" + open, open === "sprint" ? "Start sprint" : "Start race", "h-primary h-red-key")}`;
}
// src/career/hub/calendar.ts
function calendar(c, routes) {
	const list = calendars[c.tier];
	return `<div class="h-calendar ${list.length < 7 ? "h-few" : ""}">${list.map((id, i) => {
		const index = c.history.findIndex((r) => r.season === c.season && r.tier === c.tier && r.track === id), r = c.history[index], current = c.round === i;
		const inside = `<span>${flag$1(placeOf(id))}Round ${i + 1}${sprintRounds[c.tier]?.includes(id) ? "<em>Sprint</em>" : ""}</span>${map(course(id, routes), true)}<strong>${tracks[id]}</strong><small>${r ? `<b>${result(r)}</b>${scored(r)} pts` : current ? "<b>This weekend</b>" : laps(c) + " laps"}</small>`;
		return current ? btn("tab:0", inside, "h-selected") : r ? btn("report:" + index, inside, r.dnf ? "" : r.place === 1 ? "h-first" : r.place <= 3 ? "h-top" : "") : `<article>${inside}</article>`;
	}).join("")}</div>`;
}
// src/career/hub/standings.ts
var standings_exports = /* @__PURE__ */ __exportAll({
	allRaces: () => allRaces,
	constructors: () => constructors,
	drivers: () => drivers,
	seasonResults: () => seasonResults
});
const gap = (own, top) => own === top ? "–" : "−" + (top - own);
function drivers(c) {
	const list = order(c), top = c.stats[list[0]], me$4 = me(c), up = c.tier < 4 ? goals[c.tier] : 0;
	return `<div class="h-board">${panel(series[c.tier], `<table><thead><tr><th>Pos</th><th>Driver</th><th>Team</th><th>Wins</th><th>Podiums</th><th>Gap</th><th>Points</th></tr></thead><tbody>${list.map((i, j) => `<tr class="${i === me$4 ? "h-you" : ""} ${j + 1 === up ? "h-cutoff" : ""}"><td>${j + 1}</td><td>${flagOf(c, i)}${fullName(nameOf(c, i))}</td><td>${team(i >> 1, c.tier)}</td><td>${c.wins[i]}</td><td>${c.podiums[i]}</td><td>${gap(c.stats[i], top)}</td><td>${c.stats[i]}</td></tr>`).join("")}</tbody></table>`, `<b>${c.round ? `Round ${c.round} of ${calendars[c.tier].length}` : "Before round 1"}${up ? ` &nbsp;<i class="h-dash"></i> Promotion, top ${up}` : ""}</b>`, "h-scroll h-table")}${slot()}</div>`;
}
function constructors(c) {
	const sum = (i, a) => a[i * 2] + a[i * 2 + 1];
	const list = teams(c).sort((a, b) => sum(b, c.stats) - sum(a, c.stats) || sum(b, c.wins) - sum(a, c.wins) || sum(b, c.podiums) - sum(a, c.podiums));
	const top = sum(list[0], c.stats), most = Math.max(1, top);
	return `<div class="h-board h-board-wide">${panel(series[c.tier], `<table class="h-tall"><thead><tr><th>Pos</th><th>Team</th><th>Drivers</th><th>Wins</th><th>Podiums</th><th>Gap</th><th>Points</th><th></th></tr></thead><tbody>${list.map((i, j) => `<tr class="${i === c.team ? "h-you" : ""}"><td>${j + 1}</td><td>${team(i, c.tier)}</td><td>${[i * 2, i * 2 + 1].map((d) => `<span class="h-driver">${flagOf(c, d)}${fullName(nameOf(c, d))}</span>`).join("")}</td><td>${sum(i, c.wins)}</td><td>${sum(i, c.podiums)}</td><td>${gap(sum(i, c.stats), top)}</td><td>${sum(i, c.stats)}</td><td>${meter(sum(i, c.stats) / most * 100)}</td></tr>`).join("")}</tbody></table>`, `<b>${c.round ? `Round ${c.round} of ${calendars[c.tier].length}` : "Before round 1"}</b>`, "h-scroll h-table")}</div>`;
}
/** This season round by round. A finished round opens its report. */
function seasonResults(c) {
	const me$5 = me(c);
	return `<div class="h-board">${panel(`Season ${c.season}`, `<table><thead><tr><th>Rd</th><th>Circuit</th><th>Grid</th><th>Finish</th><th>Teammate</th><th>Winner</th><th>Points</th></tr></thead><tbody>${calendars[c.tier].map((id, i) => {
		const at = c.history.findIndex((r) => r.season === c.season && r.tier === c.tier && r.track === id), r = c.history[at], place = `<td>${i + 1}</td><td>${flag$1(placeOf(id))}${tracks[id]}</td>`;
		if (!r) return `<tr class="${i === c.round ? "h-next" : "h-ahead"}">${place}<td>–</td><td>${i === c.round ? "Next" : "–"}</td><td>–</td><td>–</td><td>–</td></tr>`;
		const mate = r.results.findIndex((x) => x.id === r.team * 2 + 1);
		return `<tr data-do="report:${at}" tabindex="0" class="${!r.dnf && r.place <= 3 ? "h-top" : ""}">${place}<td>P${r.grid}</td><td>${result(r)}${r.fast ? "<i class=\"h-purple\" title=\"Fastest lap\"></i>" : ""}</td><td>${r.results[mate]?.dnf ? "DNF" : "P" + (mate + 1)}</td><td>${fullName(nameIn(c, r, r.results[0].id))}</td><td>${scored(r)}</td></tr>`;
	}).join("")}</tbody></table>`, `<b>P${place(c)}, ${c.stats[me$5]} points</b>`, "h-table h-scroll")}${slot()}</div>`;
}
const allRaces = (c) => panel("Every race", c.history.map((r, i) => btn("report:" + i, `<b>${result(r)}</b>${flag$1(placeOf(r.track))}<span>${tracks[r.track]}</span><small>${classes[r.tier]}, season ${r.season}</small><b>${scored(r)} pts</b>`, "h-item h-report " + (!r.dnf && r.place <= 3 ? "h-top" : ""))).reverse().join("") || "<p>Your first race report will appear here.</p>", `<b>${c.history.length} ${c.history.length === 1 ? "race" : "races"}</b>`, "h-scroll");
// src/career/hub/rnd.ts
var rnd_exports = /* @__PURE__ */ __exportAll({
	factory: () => factory,
	upgrades: () => upgrades
});
const status = {
	done: "Fitted",
	building: "Building",
	ready: "Ready",
	short: "Pending",
	locked: "Locked"
};
const effects = {
	aero: "Downforce",
	drag: "Drag reduction",
	power: "Power",
	grip: "Grip",
	brake: "Braking",
	tyre: "Tyre life",
	tough: "Durability",
	energy: "Energy"
};
function factory(c) {
	return `<div class="h-factory">${departments.map((d, i) => {
		const level = c.fac[i], perk = c.perk[i], full = level >= 3;
		return panel(d, `<div class="h-big"><strong>${level}</strong><span>of 3</span></div><i class="h-pips">${[
			1,
			2,
			3
		].map((k) => `<i class="${level >= k ? "h-lit" : ""}"></i>`).join("")}</i>
        ${row("Research cost", level ? "−" + level * 7 + "%" : "Standard") + row("Failure risk", Math.round(failRisk(c, i) * 100) + "%")}
        <h4>${specialists[i]}</h4><p class="${perk ? "h-good" : ""}">${perk ? perkText[perk] + "." : c.visit?.dept === i ? "Visiting this weekend." : "No favour owed."}</p>
        ${btn("build:" + i, full ? "Fully expanded" : "Expand for " + fmt(facilityCost(c, i)) + " cr", full ? "" : "h-red-key", full || c.active || seasonEnd(c) || c.cash < facilityCost(c, i))}`, `<b>${c.tech.filter((id) => techById.get(id).dept === i).length} fitted</b>`);
	}).join("")}<p>The factory belongs to ${teamName(c.tier, c.team)}. Changing teams means starting again at your new one.${seasonEnd(c) ? " Building opens again once you have signed for next season." : ""}</p></div>`;
}
/** How many upgrades the factory builds at once, and what opens the next place. */
const slotNote = (c) => [
	`Recognition of 35% opens a second place, 50% a third. You have ${share(c)}%.`,
	`Recognition of 50% opens a third place. You have ${share(c)}%.`,
	""
][slots(c) - 1];
function upgrades(c, selected, message) {
	const all = techFor(c), t = all.find((n) => n.id === selected) ?? all[0], state = techState(c, t);
	const branches = departments.map((d, i) => {
		const nodes = all.filter((n) => n.dept === i);
		return `<div><h3>${d}</h3><div class="h-tree"><svg viewBox="0 0 400 100" preserveAspectRatio="none">${nodes.map((n) => n.needs.map((id) => {
			const parent = nodes.find((p) => p.id === id);
			if (!parent) return "";
			const x = parent.col * 100 + 50;
			return `<path d="M${x} ${parent.row * 50 + 25}H${x + 50}V${n.row * 50 + 25}H${n.col * 100 + 50}" vector-effect="non-scaling-stroke"/>`;
		}).join("")).join("")}</svg>${nodes.map((n) => {
			const s = techState(c, n);
			return `<button style="grid-area:${n.row + 1}/${n.col + 1}" data-do="node:${n.id}" class="h-node h-${s} ${n === t ? "h-selected" : ""}"><b>${n.name}</b><small>${s === "short" ? techCost(c, n) + " RP" : status[s]}</small></button>`;
		}).join("")}</div></div>`;
	}).join("");
	const chart = teams(c).map((i) => ({
		i,
		v: teamRating(c, i)[t.dept]
	})).sort((a, b) => b.v - a.v);
	const missing = t.needs.filter((id) => all.some((n) => n.id === id) && !c.tech.includes(id)).map((id) => techById.get(id).name);
	const over = seasonEnd(c);
	const reason = over && state !== "done" ? "The season is over. Sign a contract to carry on developing." : c.grid ? "Grid set. Development is locked until the next round." : missing.length ? "Needs " + missing.join(" and ") + "." : state === "short" ? c.jobs.length >= slots(c) ? ("The factory is full. " + slotNote(c)).trim() : `You need ${fmt(techCost(c, t) - c.rp)} more RP.` : {
		done: "Fitted to the car.",
		building: "In production.",
		ready: "",
		locked: ""
	}[state];
	return `<div class="h-rnd"><section class="h-branches">${branches}</section>
    <div class="h-stack">${panel(t.name, `<p>${t.note}</p>${Object.entries(t.fx).map(([k, v]) => row(effects[k], "+" + v + "%")).join("")}
      ${row("Build time", t.rounds + (t.rounds === 1 ? " round" : " rounds")) + row("Failure risk", Math.round(failRisk(c, t.dept) * 100) + "%")}
      ${c.perk[t.dept] && state !== "done" ? `<p class="h-good">${specialists[t.dept]}: ${perkText[c.perk[t.dept]].toLowerCase()}.</p>` : ""}${reason ? `<p>${reason}</p>` : ""}
      ${state === "done" || state === "building" ? "" : btn("research:" + t.id, "Research for " + fmt(techCost(c, t)) + " RP", "h-red-key", !!c.grid || over || state !== "ready")}`)}${panel("Production", `${message ? `<p role="status">${esc(message)}</p>` : ""}${c.jobs.map((j) => {
		const n = Math.max(1, j.ready - c.round);
		return `<div class="h-job"><span>${techById.get(j.id).name}<small>${n} ${n === 1 ? "round" : "rounds"}</small></span>${btn("rush:" + j.id, "Rush " + fmt(Math.round(rushCost(c, j))) + " cr", "", !!c.grid || over || c.cash < rushCost(c, j))}</div>`;
	}).join("") || "<p>Nothing in production.</p>"}${slotNote(c) ? `<p>${slotNote(c)}</p>` : ""}`, `<b>${c.jobs.length} / ${slots(c)}</b>`)}${panel("Car wear", `<i class="h-meter ${c.wear > 50 ? "h-red" : ""}"><i style="width:${c.wear}%"></i></i>${btn("repair", c.wear ? "Repair for " + fmt(repairCost(c)) + " cr" : "No repairs needed", "", !!c.grid || !c.wear || c.cash < repairCost(c))}`, `<b>${c.wear}%</b>`)}</div>
    ${panel(departments[t.dept], chart.map(({ i, v }) => `<div class="h-gauge ${i === c.team ? "h-mine" : ""}">${team(i, c.tier)}<i class="h-meter"><i style="width:${v}%"></i></i><b>${v}</b></div>`).join(""), "<b>Rating</b>", "h-scroll")}</div>`;
}
// src/career/hub/contract.ts
const box = (value, name, cls) => `<div class="h-mark ${cls}"><b>${value}</b><span>${name}</span></div>`;
const sheet = (title, note, body, cls = "") => `<section class="h-sheet ${cls}"><header><h2>${title}</h2><p>${note}</p></header><div class="h-body" tabindex="0">${body}</div></section>`;
/** Rating by race weekend between the target and the lowest rating that keeps the seat. */
function chart(c) {
	const p = performance$1(c), runs = p.points.slice(-10), values = [
		p.target,
		p.retain,
		p.current,
		...runs.map((r) => r.rating)
	];
	let lo = Math.floor((Math.min(...values) - 1) / 5) * 5, hi = Math.ceil((Math.max(...values) + 1) / 5) * 5;
	if (hi - lo < 10) hi = lo + 10;
	if (hi > 100) {
		hi = 100;
		lo = Math.min(lo, 90);
	}
	const y = (v) => ((hi - v) / (hi - lo) * 100).toFixed(2), step = hi - lo > 25 ? 10 : 5;
	const ticks = Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
	const n = runs.length, x = (i) => (i + 1) / n * 100;
	const next = calendars[c.tier].slice(c.round, c.round + 10);
	const marks = n ? runs.map((r, i) => ({
		at: x(i),
		code: r.code,
		nation: r.nation,
		off: false
	})) : next.map((id, i) => ({
		at: (i + 1) / next.length * 100,
		code: roundCode(id),
		nation: placeOf(id),
		off: true
	}));
	const line = n ? `0,${y(runs[0].rating)} ` + runs.map((r, i) => `${x(i)},${y(r.rating)}`).join(" ") : `0,${y(p.current)} 100,${y(p.current)}`;
	return `<div class="h-chart"><b class="h-axis-y">Driver rating</b><div class="h-plot">${ticks.map((t) => `<span class="h-tick" style="top:${y(t)}%">${t}</span>`).join("")}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Driver rating ${n ? "from " + runs[0].rating + " to " + runs[n - 1].rating : p.current}, target ${p.target}, retain seat ${p.retain}"><polyline class="${n ? "" : "h-flat"}" points="${line}"/></svg>
    <i class="h-limit h-target" style="top:${y(p.target)}%"><span>Target</span></i><i class="h-limit h-retain" style="top:${y(p.retain)}%"><span>Retain seat</span></i>
    ${n ? "" : `<p class="h-chart-note" style="top:${y(p.current)}%">You start on ${p.current}. Your first race adds a point to this line.</p>`}
    ${marks.map((m) => `<span class="h-stop ${m.off ? "h-off" : ""}" style="left:${m.at}%">${roundFlag(m.nation)}${m.code}</span>`).join("")}</div><b class="h-axis-x">Race weekend</b></div>`;
}
function terms(c) {
	const d = c.deal;
	return `<div class="h-pair"><div><h4>Terms with ${teamName(c.tier, c.team)}</h4>${row("Pay per race", fmt(d.pay) + " cr") + row("Win bonus", fmt(d.win) + " cr") + row("Race target", "P" + d.target) + row("Role", roles[d.role]) + row("Contract ends", "This season")}
    <p>${roleNotes[d.role]}.${d.say ? " Development say: 15% more RP." : ""}</p>
    <h4>Your standing</h4>${row("Team trust", c.trust + "%") + meter(c.trust, c.trust < 35 ? "h-red" : "h-ok") + row("Teammate bond", c.bond + "%") + meter(c.bond) + row("Reputation", c.rep + "%") + meter(c.rep) + row("Licence points", c.licence + " / 12")}</div>
    <div><h4>Objectives</h4>${progress(c)}<h4>Mid-season review</h4><p class="${[
		"",
		"h-good",
		"",
		"h-warn"
	][d.review]}">${[
		"Held halfway through the season. Two objectives on schedule keep the team happy.",
		"Passed. The team is happy.",
		"Passed, but more is expected.",
		"Failed. The team will not renew your contract."
	][d.review]}</p>
    <h4>${c.tier === 4 ? "Championship" : "Promotion to " + classes[c.tier + 1]}</h4><p>${c.tier === 4 ? "Win the drivers’ title." : `Top ${goals[c.tier]} in the standings, 30% trust and fewer than 10 licence points. You are P${place(c)}.`}</p>
    <p>Below 35% trust at the end of the season, there is no new offer. ${c.bond > 70 ? "Your teammate helps defend your place." : "Above 70% bond, your teammate helps defend your place."}</p></div></div>`;
}
/** Every team's interest, with a secret meeting where one is possible. */
const suitors = (c) => teams(c).sort((a, b) => interest$1(c, b) - interest$1(c, a)).map((i) => {
	const v = interest$1(c, i), mine = i === c.team;
	return `<div class="h-suitor ${mine ? "h-mine" : ""}">${team(i, c.tier)}${meter(v, v >= 50 ? "h-ok" : "")}<b>${v}%</b>${mine ? "<small>Your team</small>" : c.met.includes(i) ? "<small>Met</small>" : btn("meet:" + i, "Meet", "", !canMeet(c, i))}</div>`;
}).join("");
function contract(c, part, message) {
	const p = performance$1(c), short = p.target - p.current;
	return `<div class="h-trio"><section class="h-panel h-column"><div><b class="h-label">Contract goals</b><h3>${short > 0 ? "Increase rating by " + short : short < 0 ? "Target beaten by " + -short : "Target rating reached"}</h3>
    <p>${short > 0 ? "The team expects you to reach your target by the end of this season." : "The team expects you to hold this rating until the end of the season."}</p>
    ${box(p.target, "Target", "h-target") + box(p.current, "Current", "h-now") + box(p.retain, "Retain seat", "h-retain")}</div>
    <div class="h-menu"><b class="h-label">Contract information</b>${pick("part:0", "Contract performance", part === 0) + btn("sub:1", "Recognition", "h-item") + pick("part:2", "Review contract", part === 2) + pick("part:3", "Seat interest", part === 3)}</div></section>
    ${[
		() => sheet("Contract performance", "Driver rating (RTG) progress over recent race weekends", chart(c), "h-sheet-chart"),
		() => "",
		() => sheet("Review contract", "What you signed, and how you are doing against it", terms(c)),
		() => sheet("Seat interest", "Teams above 50% make an offer at the end of the season", `${message ? `<p role="status">${esc(message)}</p>` : ""}${suitors(c)}`)
	][part]()}${slot()}</div>`;
}
// src/career/hub/recognition.ts
const chip = (value, name, way, end, note = "") => {
	return `<span class="h-chip" title="${note}"><svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="${way === "l" ? end ? "M12 1H99L88 20 99 39H12L1 20Z" : "M12 1H99V39H12L1 20Z" : end ? "M88 1H1L12 20 1 39H88L99 20Z" : "M88 1H1V39H88L99 20Z"}"/></svg><b>${value}</b>${name}</span>`;
};
function recognition(c) {
	const r = recognition$1(c), me$3 = me(c), rating$1 = (id) => rating(c, id).overall;
	const signed = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1) + "%";
	const extra = r.bonus > 0 ? Math.min(60, r.bonus / r.you * 100) : 0;
	const focusOf = (id) => chip(focus(c, id), "FOC", id === me$3 ? "l" : "r", false, focusNote), ratingOf = (id) => chip(rating$1(id), "RTG", id === me$3 ? "l" : "r", true, "Driver rating");
	return `<div class="h-recognition">${slot()}<header>${arrows}<h1 class="h-outline">Recognition</h1></header>
  <div class="h-share"><div class="h-names"><span>${fullName(c.name)}</span><span>${fullName(nameOf(c, me$3 + 1))}</span></div>
    <div class="h-tug" style="--you:${r.you}%"><div style="--extra:${extra}%"><b>${r.you}<small>%</small></b></div><div><b>${r.mate}<small>%</small></b></div></div>
    <div class="h-chips"><span>${ratingOf(me$3) + focusOf(me$3)}</span><span>${focusOf(me$3 + 1) + ratingOf(me$3 + 1)}</span></div></div>
  <div class="h-perks"><div class="h-bonus-chip"><svg viewBox="0 0 224 40" preserveAspectRatio="none" aria-hidden="true"><path d="M14 1H210L223 20 210 39H14L1 20Z"/></svg><span>Inc. ${signed(r.bonus)} bonus</span></div>
    <div class="h-perk-head"><span>Perk</span><span>Recognition</span></div>
    <ol>${r.perks.map((p, i) => `<li class="${p.open ? "h-open" : ""}"><span>${p.name}</span><b>${chevrons(1 + Math.min(2, Math.floor(i / 2)))}${p.at}%</b></li>`).join("")}</ol>
    <dl class="h-breakdown">${r.parts.map((p) => `<div><dt>${p.name}</dt><dd>${signed(p.value)}</dd></div>`).join("")}</dl></div></div>`;
}
// src/career/hub/statistics.ts
const shortName = (name) => name.normalize("NFD").replace(/[^\p{L} ]/gu, "").trim().split(" ").pop().slice(0, 3).toUpperCase();
function statistics(c) {
	const s = statistics$1(c), raced = c.history.length > 0, mean = (n) => raced && n ? String(n) : "–";
	const tiles = [
		[
			"driverTitle",
			"Drivers’",
			"championships",
			s.championships
		],
		[
			"teamTitle",
			"Constructors’",
			"championships",
			s.teamTitles
		],
		[
			"pole",
			"Pole",
			"positions",
			s.poles
		],
		[
			"star",
			"Total",
			"points",
			fmt(s.points)
		],
		[
			"wins",
			"Race",
			"wins",
			s.wins
		],
		[
			"podium",
			"Podium",
			"finishes",
			s.podiums
		],
		[
			"finish",
			"Average",
			"finish",
			mean(s.averageFinish)
		],
		[
			"grid",
			"Average",
			"grid",
			mean(s.averageGrid)
		],
		[
			"road",
			"Kilometres",
			"driven",
			fmt(s.kilometres)
		],
		[
			"watch",
			"Fastest",
			"laps",
			s.fastestLaps
		],
		[
			"loop",
			"Laps",
			"driven",
			fmt(s.laps)
		],
		[
			"pen",
			"Teams",
			"joined",
			s.teams
		]
	];
	const line = (name, value) => `<dt>${name}</dt><dd>${value}</dd>`;
	return `<div class="h-stats"><section class="h-portrait">${slot()}<dl>${line("Driver name", esc(c.name)) + line("Short name", esc(shortName(c.name))) + line("Driver number", String(numberOf(c, me(c)))) + line("Team", teamName(c.tier, c.team)) + line("Country / region", flag$1(codeOf(c.nation)) + esc(c.nation))}</dl></section>
  <section class="h-tiles">${tiles.map(([name, a, b, v]) => `<div>${icon(name)}<span>${a}<br>${b}</span><b>${v}</b></div>`).join("")}</section></div>`;
}
// src/career/hub/driver.ts
var driver_exports = /* @__PURE__ */ __exportAll({
	accolades: () => accolades,
	career: () => career,
	rivals: () => rivals
});
/** Head to head with the rival, or with the teammate. */
function rivals(c, part) {
	const me$2 = me(c), mate = me$2 + 1, other = part ? mate : c.rival.id, a = rating(c, me$2), b = rating(c, other), r = c.rival;
	const runs = c.history.filter((x) => x.season === c.season && x.tier === c.tier), at = (id) => order(c).indexOf(id) + 1;
	const ahead = runs.reduce((n, x) => n + Number(x.results.findIndex((y) => y.id === me$2) < x.results.findIndex((y) => y.id === other)), 0);
	const versus = (name, you, them, top = Math.max(1, you, them), low = false, mark = "") => `<div class="h-vs ${you === them ? "" : you > them !== low ? "h-up" : "h-down"}"><b>${mark}${fmt(you)}</b><span>${name}</span><b>${mark}${fmt(them)}</b><i style="--w:${low ? (1 - (you - 1) / top) * 100 : you / top * 100}%"></i><i style="--w:${low ? (1 - (them - 1) / top) * 100 : them / top * 100}%"></i></div>`;
	return `<div class="h-trio"><section class="h-panel h-column"><div><b class="h-label">Rivalry</b><h3>First to 10</h3><p>Two points for finishing ahead, one for the faster lap. Winning brings reputation and XP.</p>
    <div class="h-score"><b>${r.you}</b><span>–</span><b>${r.them}</b></div><i class="h-versus"><i style="width:${Math.min(100, r.you * 10)}%"></i><i style="width:${Math.min(100, r.them * 10)}%"></i></i><p>${r.rounds ? `After ${r.rounds} ${r.rounds === 1 ? "round" : "rounds"}.` : "Starts with the next race."} Rivalries won: ${c.rivalsBeaten}.</p></div>
    <div class="h-menu"><b class="h-label">Compare with</b>${pick("part:0", `<small>Rival</small>${person(c, r.id)}`, !part) + pick("part:1", `<small>Teammate</small>${person(c, mate)}`, !!part)}</div></section>
    ${sheet("Driver comparison", `${fullName(c.name)} &nbsp;against&nbsp; ${fullName(nameOf(c, other))}`, `${versus("Driver rating", a.overall, b.overall, 99)}${stats.map(([n, , k]) => versus(n, a[k], b[k], 99)).join("")}
      <h4>This season</h4>${versus("Position", at(me$2), at(other), count(c), true, "P") + versus("Points", c.stats[me$2], c.stats[other]) + versus("Wins", c.wins[me$2], c.wins[other]) + versus("Podiums", c.podiums[me$2], c.podiums[other]) + versus("Races ahead", ahead, runs.length - ahead)}`, "h-compare")}${slot()}</div>`;
}
function accolades(c) {
	const won = c.badges.length, up = (k) => boost(c, k);
	return `<div class="h-duo"><section class="h-panel h-column"><div><b class="h-label">Accolades</b><h3>${won} of ${accolades$1.length} earned</h3><p>Each accolade adds to your driver rating for good.</p>${meter(won / accolades$1.length * 100, "h-ok")}</div>
    <div class="h-menu"><b class="h-label">Added to your rating</b>${stats.map(([n, , k]) => `<div class="h-row"><span>${n}</span><b class="${up(k) ? "h-good" : ""}">+${up(k)}</b></div>`).join("")}</div></section>
    <div class="h-badges" tabindex="0">${[...accolades$1].sort((a, b) => Number(c.badges.includes(b.id)) - Number(c.badges.includes(a.id))).map((a) => {
		const done = c.badges.includes(a.id), have = Math.min(a.need, a.have(c));
		return `<article class="${done ? "h-won" : ""}"><h3>${a.name}</h3><p>${a.text}</p>${done ? `<b>+${a.up} ${a.stat}</b>` : `${meter(have / a.need * 100)}<small>${have} / ${a.need} &nbsp; +${a.up} ${a.stat}</small>`}</article>`;
	}).join("")}</div></div>`;
}
/** Everything before this season: totals, championships and the seasons one by one. */
function career(c, reports) {
	const h = c.history, d = (n, t) => `<div><dd>${n}</dd><dt>${t}</dt></div>`;
	return `<div class="h-duo"><section class="h-panel h-column"><div><b class="h-label">Career</b><h3>${c.champions.length ? c.champions.length + (c.champions.length === 1 ? " title" : " titles") : "Season " + c.season}</h3>
    <dl class="h-facts">${d(h.length, "starts") + d(h.filter((r) => !r.dnf && r.place === 1).length, "wins") + d(h.filter((r) => !r.dnf && r.place <= 3).length, "podiums")}</dl>
    <div class="h-row"><span>Poles</span><b>${h.filter((r) => r.grid === 1).length}</b></div><div class="h-row"><span>Fastest laps</span><b>${h.filter((r) => r.fast).length}</b></div><div class="h-row"><span>Retirements</span><b>${h.filter((r) => r.dnf).length}</b></div><div class="h-row"><span>Rivalries won</span><b>${c.rivalsBeaten}</b></div></div>
    <div class="h-menu"><b class="h-label">Seasons</b>${c.archive.map((a) => `<div class="h-row"><span>${classes[a.tier]} &nbsp;${team(a.team, a.tier)}</span><b>P${a.place} &nbsp;${a.points} pts</b></div>`).reverse().join("") || "<p>Your first season is under way.</p>"}</div></section>${reports}</div>`;
}
// src/career/hub/market.ts
var market_exports = /* @__PURE__ */ __exportAll({
	firstSort: () => firstSort,
	market: () => market,
	resort: () => resort,
	shown: () => shown,
	wage: () => wage
});
const firstSort = () => ({
	key: "acclaim",
	down: true
});
const resort = (old, key) => ({
	key,
	down: old.key === key ? !old.down : !["name", "team"].includes(key)
});
const surname = (c, id) => nameOf(c, id).trim().split(" ").pop();
const rows = (c, sort) => {
	const value = (r) => ({
		name: surname(c, r.id),
		team: teamName(c.tier, r.id >> 1),
		acclaim: r.acclaim,
		value: r.value,
		rating: r.rating
	})[sort.key];
	return market$1(c).sort((a, b) => {
		const x = value(a), y = value(b);
		return (typeof x === "string" ? x.localeCompare(y) : x - y) * (sort.down ? -1 : 1);
	});
};
/** The driver on show: the one picked, or the first in the list who is not the player. */
const shown = (c, picked, sort) => picked >= 0 && picked < count(c) ? picked : rows(c, sort).find((r) => r.id !== me(c)).id;
const wage = (c, id) => id === me(c) ? c.deal.pay : pay(id >> 1);
const slant = (v) => `<i class="h-slant" style="--w:${Math.min(100, v / 30 * 100)}%"></i>`;
function market(c, picked, sort) {
	const me$1 = me(c), list = rows(c, sort), at = shown(c, picked, sort), it = list.find((r) => r.id === at), r = rating(c, at), place = order(c).indexOf(at) + 1;
	const line = (m) => `<tr class="h-live ${m.id === at ? "h-selected" : ""} ${m.id === me$1 ? "h-own" : ""}" data-do="driver:${m.id}" tabindex="0" aria-selected="${m.id === at}"><td>${flagOf(c, m.id)}${fullName(nameOf(c, m.id))}</td><td>${team(m.id >> 1, c.tier)}</td><td><span class="h-acclaim">${m.acclaim}${slant(m.acclaim)}</span></td><td>${fmt(m.value)} cr</td><td>${m.rating}</td></tr>`;
	return `<div class="h-market"><section class="h-panel"><div class="h-body h-table"><table><thead><tr>${[
		["name", "Driver"],
		["team", "Team"],
		["acclaim", "Acclaim"],
		["value", "Mkt. value"],
		["rating", "Rating"]
	].map(([k, n]) => `<th aria-sort="${sort.key === k ? sort.down ? "descending" : "ascending" : "none"}">${btn("order:" + k, n + (sort.key === k ? `<i class="h-sort ${sort.down ? "" : "h-asc"}"></i>` : ""))}</th>`).join("")}</tr></thead><tbody>${list.filter((m) => m.id !== me$1).map(line).join("")}</tbody><tfoot>${line(list.find((m) => m.id === me$1))}</tfoot></table></div></section>
  <aside class="h-id" style="--paint:${teamPaint(c.tier, at >> 1)}"><h3>${flagOf(c, at)}<span>${fullName(nameOf(c, at))}</span></h3><p>${team(at >> 1, c.tier)}</p>
    <div class="h-id-acclaim"><b>${it.acclaim}</b><span>Acclaim</span>${slant(it.acclaim)}</div>
    <div class="h-id-rating"><b>${r.overall}</b> Rating</div><dl>${stats.map(([name, short, k]) => `<div title="${name}"><dd>${r[k]}</dd><dt>${short}</dt></div>`).join("")}</dl>
    <div class="h-id-focus" title="${focusNote}"><b>${focus(c, at)}</b> Foc</div>
    <p class="h-id-now">P${place}, ${c.stats[at]} pts${at === me$1 ? "" : ", age " + age(c, at)}</p>
    <div class="h-id-value"><b>${fmt(it.value)} cr</b><span>Market value</span></div><div class="h-id-pay"><b>${fmt(wage(c, at))} cr</b><span>Pay per race</span></div></aside>${slot()}</div>`;
}
// src/career/hub/paddock.ts
var paddock_exports = /* @__PURE__ */ __exportAll({
	interest: () => interest,
	news: () => news
});
function news(c, routes) {
	const [first, ...rest] = news$1(c), last = c.history.at(-1), story = (tag, title, body) => `<article><small>${tag}</small><h3>${esc(title)}</h3><p>${esc(body)}</p></article>`;
	const told = new Set(rest.map((n) => n.title)), moves = c.moves.filter(([t]) => !told.has(t));
	return `<div class="h-news">${first ? `<article class="h-lead">${map(course(last && last.season === c.season && last.tier === c.tier ? last.track : venue(c), routes), true)}<small>${first.tag}</small><h2>${esc(first.title)}</h2><p>${esc(first.body)}</p></article>` : ""}<div class="h-stories" tabindex="0">${rest.map((n) => story(n.tag, n.title, n.body)).join("")}${moves.map(([t, b]) => story("Transfer", t, b)).join("")}${rest.length + moves.length < 3 ? story("Paddock", "More after the next race", "Race reports, rumours and driver moves appear here through the season.") : ""}</div></div>`;
}
function interest(c, message = "") {
	const mean = (i) => Math.round(teamRating(c, i).reduce((a, b) => a + b, 0) / 4);
	const cars = Array.from({ length: count(c) / 2 }, (_, i) => ({
		i,
		v: mean(i)
	})).sort((a, b) => b.v - a.v);
	return `<div class="h-interest">${panel("Interest in you", `${message ? `<p role="status">${esc(message)}</p>` : ""}${suitors(c)}`, "<b>50% earns an offer</b>", "h-scroll")}
  <div class="h-stack">${panel("Secret meetings", `<p>Between races you can meet one other team per round. It adds 10% interest and raises what they offer at the end of the season.</p><p>One meeting in four leaks, and costs you 10% trust with ${teamName(c.tier, c.team)}. Teams below 25% interest will not talk. Meetings stop once the grid is set.</p><h4>How teams judge you</h4><p>Each team compares your finish with its own target, and with its best driver. Contact, penalties and retirements count against you.</p>`)}${panel("Car performance", cars.map(({ i, v }) => `<div class="h-gauge ${i === c.team ? "h-mine" : ""}">${team(i, c.tier)}${meter(v)}<b>${v}</b></div>`).join(""), "<b>All departments</b>")}</div></div>`;
}
// src/career/race/time.ts
const time = (s) => {
	if (!Number.isFinite(s) || s <= 0) return "--";
	const ms = Math.round(s * 1e3);
	return Math.floor(ms / 6e4) + ":" + (ms % 6e4 / 1e3).toFixed(3).padStart(6, "0");
};
// src/career/hub/results.ts
var results_exports = /* @__PURE__ */ __exportAll({
	moment: () => moment,
	podium: () => podium,
	results: () => results,
	season: () => season
});
/** Podium first, with the three drivers behind the text. */
function podium(c, r) {
	const top = r.results.slice(0, 3), place = (i) => {
		const a = top[i], parts = nameIn(c, r, a.id).split(" "), last = parts.pop();
		return `<div class="${a.id === r.team * 2 ? "h-mine" : ""}" style="--at:var(--step${i + 1})"><b>${i + 1}</b><span><small>${esc(parts.join(" ")) || "&nbsp;"}</small><strong>${esc(last)}</strong>${team(a.id >> 1, r.tier)}</span></div>`;
	};
	return `<div class="h-stand">${slot()}<div class="h-headline-big">${tag(series[r.tier] + ", round " + (calendars[r.tier].indexOf(r.track) + 1))}<h1 class="h-outline">${tracks[r.track]}</h1></div>
  <div class="h-places">${[
		1,
		0,
		2
	].map(place).join("")}</div>
  <div class="h-panel h-you-line"><span><small>Your race</small><strong>${result(r)}</strong></span><span><small>Started</small><strong>P${r.grid}</strong></span><span><small>Points</small><strong>${r.points}</strong></span>${btn("page", "Continue", "h-primary h-red-key")}</div></div>`;
}
function results(c, r) {
	const name = (i) => esc(nameIn(c, r, i));
	return `<div class="h-split h-results">${panel("Classification", `<table><thead><tr><th>Pos</th><th>Driver</th><th>Team</th><th>Gap</th><th>Best lap</th><th>Penalty</th><th>Pts</th></tr></thead><tbody>
  ${r.results.map((a, i) => `<tr class="${a.id === r.team * 2 ? "h-you" : ""}"><td>${i + 1}</td><td>${flagIn(c, r, a.id)}${fullName(nameIn(c, r, a.id))}</td><td>${team(a.id >> 1, r.tier)}</td><td>${a.dnf ? "DNF" : i ? "+" + (a.time - r.results[0].time).toFixed(3) : time(a.time)}</td><td>${a.best ? time(a.best) : "–"}</td><td>${a.penalty ? "+" + a.penalty + "s" : "–"}</td><td>${a.dnf ? 0 : points[i] ?? 0}</td></tr>`).join("")}</tbody></table>`, `<b>${tracks[r.track]}</b>`, "h-scroll h-table")}
  <div class="h-side-col"><div class="h-stack">${panel("Your race", `<div class="h-big"><strong>${result(r)}</strong><span>${r.dnf ? "Did not finish" : r.grid - r.place > 0 ? "Up " + (r.grid - r.place) + " from P" + r.grid : r.grid === r.place ? "Held your grid place" : "Down " + (r.place - r.grid) + " from P" + r.grid}</span></div><p>${esc(r.note.replaceAll(" · ", ". "))}</p>`)}${panel("Earned", row("Resource points", plus(r.rp ?? 0)) + row("Experience", plus(r.xp ?? 0) + " XP") + row("Cash", plus(r.cash) + " cr") + row("Team trust", plus(r.trust)) + (r.rival ? row("Rivalry with " + name(r.rival.id), r.rival.you + " – " + r.rival.them) : "") + (r.bonus !== void 0 ? row(objectives[r.tier], r.bonus ? "+" + r.bonus + " cr" : "Missed") : ""))}${r.season === c.season && r.tier === c.tier ? panel("Contract", progress(c), `<b>Target P${aim(c)}</b>`) : ""}</div><div class="h-actions">${btn("page", "Podium", "h-item") + btn("back", "Continue", "h-primary h-red-key")}</div></div></div>`;
}
/** One message at a time: objectives met, rivalries settled, accolades, the mid-season review. */
function moment(c, p) {
	return `<div class="h-moment ${p.bad ? "h-bad" : ""}">${slot()}<header>${arrows}<h1 class="h-outline">${p.tag}</h1></header>
  <div class="h-panel h-result"><h2>${esc(p.title)}</h2><p>${esc(p.text)}</p>${p.gain ? `<strong>${p.gain}</strong>` : ""}</div>${btn("next-post", c.inbox.length > 1 ? "Next" : "Continue", "h-primary h-red-key")}</div>`;
}
const termRows = (c, t) => row("Pay per race", fmt(t.pay) + " cr") + row("Win bonus", fmt(t.win) + " cr") + row("Race target", "P" + t.target) + row(roles[t.role], roleNotes[t.role]) + (t.say ? row("Development say", "15% more RP") : "");
function season(c, chosen) {
	const tier = nextTier(c), up = tier > c.tier, title = place(c) === 1 && c.stats[me(c)] > 0, wins = c.wins[me(c)], list = offers(c), at = list.includes(chosen) ? chosen : list[0], t = terms$1(c, at, tier), talk = c.talks[at];
	return `<div class="h-season">${slot()}<div class="h-panel h-event">${tag("Season " + c.season + " complete")}<h1 class="${title ? "h-gold" : ""}">${title ? c.tier === 4 ? "World Champion" : classes[c.tier] + " champion" : up ? "Promoted to " + classes[tier] : "P" + place(c) + " in " + classes[c.tier]}</h1>
  <dl class="h-facts"><div><dd>${c.podiums[me(c)]}</dd><dt>podiums</dt></div><div><dd>${c.stats[me(c)]}</dd><dt>points</dt></div><div><dd>${wins}</dd><dt>${wins === 1 ? "win" : "wins"}</dt></div><div><dd>${c.deal.goals.filter((g) => g.done).length}/3</dd><dt>objectives</dt></div></dl>
  <p>${up ? "A new series means a new car and a new field." : "New rules next season reset advanced upgrades."}</p></div>
  ${panel(classes[tier] + " offers", list.map((i) => btn("offer:" + i, `${team(i, tier)}<span>${fmt(terms$1(c, i, tier).pay)} cr</span>${meter(interest$1(c, i))}`, "h-item h-offer " + (i === at ? "h-selected" : ""))).join(""), `<b>${list.length}</b>`, "h-scroll")}
  ${panel(teamName(tier, at), `${termRows(c, t)}<h4>Negotiate</h4>${talk ? `<p class="${talk.ok ? "h-good" : "h-warn"}">${asks[talk.ask]}: ${talk.ok ? "agreed." : "refused. They will not discuss it again."}</p>` : `<p>You can ask for one thing. Chance: ${askChance(c, at).toLowerCase()}.</p><div class="h-asks">${asks.map((a, k) => btn("ask:" + at + ":" + k, `<b>${a}</b><small>${askNotes[k]}</small>`, "h-item")).join("")}</div>`}${btn("sign:" + at, own(c, at) ? "Stay with " + teamName(tier, at) : "Sign with " + teamName(tier, at), "h-primary h-red-key")}`, own(c, at) ? "<b>Your team</b>" : "")}</div>`;
}
// src/career/hub/shell.ts
const tabs = [
	"Overview",
	"Calendar",
	"Driver details",
	"R&D",
	"Paddock",
	"Standings",
	"Settings"
];
const subTabs = [
	[],
	[],
	[
		"Contract",
		"Recognition",
		"Statistics",
		"Rivals",
		"Accolades",
		"Customisation"
	],
	["Upgrades", "Factory"],
	[
		"News",
		"Driver market",
		"Teams"
	],
	[
		"Drivers",
		"Teams",
		"Season results",
		"Career history"
	],
	[]
];
const steps = [
	"Driver licence",
	"Team",
	"Race settings"
];
/** Pages with something the player has not opened yet, as "tab:sub", with a mark that changes when there is more. */
function marks(c) {
	const ready = c.grid ? 0 : techFor(c).filter((t) => techState(c, t) === "ready").length;
	return {
		"2:4": c.badges.length ? String(c.badges.length) : "",
		"2:5": "open",
		"3:0": ready ? c.season + "." + c.round : "",
		"4:0": c.history.length ? c.history.length + "." + c.wire.length : "",
		"4:1": c.moves.length ? "s" + c.season : ""
	};
}
const hint = (cls, keys, pad) => `<span class="h-hint ${cls}" aria-hidden="true">${keys.map((k) => `<kbd class="h-key">${k}</kbd>`).join("")}${pad.map((k) => `<kbd class="h-shoulder">${k}</kbd>`).join("")}</span>`;
function header(c, tab, sub, step, seen) {
	if (step) return `<header class="h-top-bar"><nav><span class="h-tab h-current">New career</span></nav><div class="h-subs"><div class="h-band">${steps.map((n, i) => `<span class="h-tab ${i === step - 1 ? "h-current" : ""}">${n}</span>`).join("")}</div></div></header>`;
	const now = marks(c), fresh = (k) => !!now[k] && now[k] !== seen[k];
	const gem = (on) => on ? "<i class=\"h-gem\" title=\"New\"></i>" : "";
	const lv = levelOf(c), from = 125 * (lv - 1) ** 2, to = 125 * lv ** 2, xp = (c.xp - from) / (to - from) * 100;
	const list = subTabs[tab];
	return `<header class="h-top-bar"><nav>${tabs.map((n, i) => `<span>${btn("tab:" + i, n, i === tab ? "h-tab h-current" : "h-tab")}${gem(i !== tab && Object.keys(now).some((k) => k.startsWith(i + ":") && fresh(k)))}</span>`).join("")}${hint("", ["Q", "E"], ["LB", "RB"])}</nav>${list.length ? `<div class="h-subs"><div class="h-band">${list.map((n, i) => `<span>${btn("sub:" + i, n, i === sub ? "h-tab h-current" : "h-tab")}${gem(i !== sub && fresh(tab + ":" + i))}</span>`).join("")}</div>${hint("h-low", ["Z", "C"], ["LT", "RT"])}</div>` : ""}<div class="h-money"><b>${esc(c.name)}</b><div><span class="h-level" title="Driver level ${lv}, ${Math.round(xp)}% to the next"><i style="--xp:${xp}%"></i><em>${lv}</em></span><span title="Resource points">${hex}${fmt(c.rp)}</span><span title="Credits">${coin}${fmt(c.cash)}</span></div></div></header>`;
}
// src/career/hub/settings.ts
const difficulty = (v) => v < 30 ? "Beginner" : v <= 60 ? "Club" : v <= 85 ? "Pro" : v <= 100 ? "Elite" : "Legend";
const labels = {
	steer: "Steering",
	brake: "Automatic braking",
	traction: "Traction control",
	line: "Racing line",
	aero: "Automatic straight mode",
	energy: "Automatic energy",
	flashbacks: "Flashbacks"
};
function controls(c) {
	const select = (key, label, names, index) => `<label>${label}<select name="${key}">${options(names, index)}</select></label>`;
	return `<fieldset ${c.active ? "disabled" : ""}><label>AI difficulty <output>${difficulty(c.ai)}</output><input type="number" aria-label="AI difficulty value" min="0" max="110" name="ai" value="${c.ai}"></label>
  <input type="range" aria-label="AI difficulty" min="0" max="110" name="slider" value="${c.ai}">
  ${select("distance", "Race distance", distances, c.distance)}
  ${Object.keys(labels).map((k) => select(k, labels[k], k === "line" ? [
		"Off",
		"Corners",
		"Full"
	] : k === "flashbacks" ? [
		"0",
		"1",
		"2",
		"3",
		"4",
		"5"
	] : ["Off", "On"], Number(c.assists[k]))).join("")}</fieldset>`;
}
// src/career/hub/create.ts
function create(c, step) {
	return `<div class="h-create"><section class="h-panel"><h2>${[
		"",
		"Who is driving?",
		"Choose a team",
		"Set the difficulty"
	][step]}</h2><div class="h-body">
  ${step === 1 ? `<label>Driver name<input name="driver" required maxlength="22" placeholder="Your name" autocomplete="off" value="${esc(c.name)}"></label>${btn("suggest", "Suggest a name", "h-item")}<label>Nationality<select name="nation">${options(countries, countries.indexOf(c.nation))}</select></label><p>You start in karts. Four promotions take you to F1.</p>` : step === 2 ? teams(c).map((i) => {
		const t = terms$1({
			...c,
			team: i
		}, i, 0);
		return btn("team:" + i, `${team(i, c.tier)}<span>Target P${t.target}</span><b>${fmt(t.pay)} cr</b>`, "h-item h-offer " + (c.team === i ? "h-selected" : ""));
	}).join("") : `<div class="h-presets">${[
		"Easy",
		"Standard",
		"Hard"
	].map((n, i) => btn("preset:" + i, n, "h-item " + (c.ai === [
		25,
		60,
		90
	][i] ? "h-selected" : ""))).join("")}</div>${controls(c)}`}
  </div><div class="h-actions">${step > 1 ? btn("back", "Back", "h-item") : ""}${btn("next", step === 3 ? "Sign with " + teamName(c.tier, c.team) : "Continue", "h-primary h-red-key")}</div></section>${slot()}</div>`;
}
export { driver_exports as D, market_exports as M, paddock_exports as P, record_exports as R, rnd_exports as RD, results_exports as RS, state_exports as S, standings_exports as ST, calendar, contract, create, dialog, header, recognition, statistics, weekend };
