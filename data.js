/* Edit this file to add replay pairs or update the reported results.
   Each replay pair uses the same clock. moment is seconds into the extracted clip. */
function coinDepositResults() {
  const trials = 13;
  const groups = [
    {demos: 20, act: 0, updated: 5, method: 'WSP'},
    {demos: 40, act: 7, updated: 12, method: 'WSP'},
    {demos: 60, act: 12, updated: 13, method: 'Fine-tuning + WSP'}
  ];
  const first = groups[0];
  const series = (name, key) => ({
    name,
    values: groups.map(group => 100 * group[key] / trials),
    count: groups.map(group => group[key] + '/' + trials)
  });
  return {
    trials, groups,
    scope: trials + ' trials per policy at each training size',
    title: 'SO-101 coin deposit',
    description: `With ${first.demos} demos, WSP raised success from ${first.act}/${trials} to ${first.updated}/${trials}.`,
    note: 'The 20- and 40-demo policies used WSP alone. For 60 demos, ManiCycle fine-tuned ACT on nine of the original demonstrations, then edited the action head with WSP.',
    columnLabel: 'Training set',
    labels: groups.map(group => group.demos + ' demos'),
    series: [series('Initial ACT', 'act'), series('Updated ACT', 'updated')],
    type: 'bar'
  };
}

window.ManiCycleData = {
  replays: [
    {
      id: 'l37', featured: true, label: 'Bowl rim', task: 'L37', title: 'The fingers miss the bowl rim', method: 'WSP',
      beforeRound: 'R2', afterRound: 'R3', moment: 2.75,
      story: 'Before the update, the fingers lift without pinching the rim. After the alignment edit, both finger pads engage the rim and the bowl rises with the gripper.',
      mechanism: 'On development trials, correcting the approach alignment recovered three starts. Changing the hold alone recovered none. The WSP update edited ACT action-head weights and biases.'
    },
    {
      id: 'l51', featured: true, label: 'Butter grasp', task: 'L51', title: 'The butter slips at lift onset', method: 'WSP',
      beforeRound: 'R1', afterRound: 'R2', moment: 2.60,
      story: 'The initial ACT policy loses contact as the package leaves the surface. The updated policy keeps both finger pads on the package through lift onset.',
      mechanism: 'The final edit changed one scalar in the ACT action head to adjust the pre-grasp approach. It was applied to an intermediate WSP checkpoint in the same round. The left clip shows the original R1 ACT policy.'
    },
    {
      id: 'l19', featured: true, label: 'Moka pot', task: 'L19', title: 'The fingers lose the lid knob', method: 'DAgger-style correction',
      beforeRound: 'R2', afterRound: 'R3', moment: 2.60,
      story: 'The R2 gripper briefly catches the knob and then loses contact. After the update, both fingers hold the knob as the pot starts to lift.',
      mechanism: 'Successful takeovers supplied corrective action labels around approach, closure, and lift. A constrained fit used those labels to update the ACT action head.'
    },
    {
      id: 'l09', task: 'L09', title: 'Put the black bowl on the plate',
      method: 'Targeted demonstrations', beforeRound: 'R1', afterRound: 'R2', moment: 2.85,
      story: 'Both policies lift the black bowl. Compare how each lines up with the plate rim while lowering the bowl.',
      panel: 'Historical confirmation', seed: 86
    },
    {
      id: 'l13', task: 'L13', title: 'Put the black bowl at the front on the plate',
      method: 'Targeted demonstrations', beforeRound: 'R1', afterRound: 'R2', moment: 3.10,
      story: 'Compare where each gripper lowers the front bowl before releasing it, and how the bowl sits relative to the plate rim.',
      panel: 'Historical confirmation', seed: 87
    },
    {
      id: 'l21', task: 'L21', title: 'Turn on the stove and put the frying pan on it',
      method: 'DAgger-style demonstrations', beforeRound: 'R2', afterRound: 'R3', moment: 3.50,
      story: 'Watch the final contact with the pan handle and the path the pan takes onto the burner.',
      panel: 'Historical confirmation', seed: 26
    },
    {
      id: 'l38', task: 'L38', title: 'Put the right moka pot on the stove',
      method: 'Targeted demonstrations', beforeRound: 'R1', afterRound: 'R2', moment: 2.90,
      story: 'The reference fingers separate from the lid knob. The updated gripper keeps contact and continues lifting the pot.',
      panel: 'Official LIBERO panel', seed: 62138107
    },
    {
      id: 'l39', task: 'L39', title: 'Turn off the stove',
      method: 'Targeted demonstrations', beforeRound: 'R2', afterRound: 'R3', moment: 4.45,
      story: 'Use the close-up to compare how far each gripper turns the stove knob.',
      panel: 'Official LIBERO panel', seed: 69339334
    },
    {
      id: 'l42', task: 'L42', title: 'Put the frying pan under the cabinet shelf',
      method: 'Targeted demonstrations', beforeRound: 'R1', afterRound: 'R2', moment: 3.95,
      story: 'The side view shows how the gripper controls the pan handle as the pan moves under the cabinet shelf.',
      panel: 'Separate challenge confirmation', seed: 62242552,
      context: 'The task-level rates in Results use the paper’s standard test panel. This example comes from a separate challenge set.'
    },
    {
      id: 'l43', task: 'L43', title: 'Put the white bowl on top of the cabinet',
      method: 'Targeted demonstrations', beforeRound: 'R1', afterRound: 'R2', moment: 2.70,
      story: 'Watch the instant after the gripper closes. The reference fingers rise without the bowl, while the updated gripper raises it.',
      panel: 'Historical confirmation', seed: 81
    },
    {
      id: 'l49', task: 'L49', title: 'Pick up the tomato sauce and put it in the basket',
      method: 'Targeted demonstrations', beforeRound: 'R2', afterRound: 'R3', moment: 3.70,
      story: 'Compare the lift and the first part of the transfer. The updated gripper carries the jar away from the work surface.',
      panel: 'Replacement LIBERO test panel', seed: 3949002,
      context: 'This example uses the replacement 20-start test panel.'
    },
    {
      id: 'l58', task: 'L58', title: 'Pick up the ketchup and put it in the tray',
      method: 'Targeted demonstrations', beforeRound: 'R1', afterRound: 'R2', moment: 3.35,
      story: 'Watch how much the ketchup bottle tilts as the gripper starts lifting it, and whether it stays in the grasp.',
      panel: 'Historical confirmation', seed: 88
    },
    {
      id: 'l60', task: 'L60', title: 'Pick up the black bowl on the left and put it in the tray',
      method: 'WSP + targeted demonstrations', beforeRound: 'R1', afterRound: 'R2', moment: 2.90,
      story: 'Compare the bowl angle and descent as the grippers bring it toward the tray opening.',
      panel: 'Official LIBERO panel', seed: 69360347,
      context: 'Both policies succeeded on 19 of 20 starts in this panel. This example shows one recovered rollout.'
    },
    {
      id: 'l69', task: 'L69', title: 'Put the chocolate pudding to the left of the plate',
      method: 'WSP', beforeRound: 'R1', afterRound: 'R2', moment: 3.15,
      story: 'Watch whether the pudding package travels with the gripper as it moves toward the side of the plate.',
      panel: 'Official LIBERO panel', seed: 107
    },
    {
      id: 'l85', task: 'L85', title: 'Pick up the white mug and place it to the right of the caddy',
      method: 'Targeted demonstrations', beforeRound: 'R2', afterRound: 'R3', moment: 3.25,
      story: 'The white mug tumbles out of the reference grasp. The updated gripper carries it upright.',
      panel: 'Official LIBERO panel', seed: 84
    },
    {
      id: 's02', task: 'S02', title: 'Pick up the black bowl from table center and place it on the plate',
      method: 'WSP', beforeRound: 'R1', afterRound: 'R2', moment: 2.75,
      story: 'From the low side view, the reference fingers separate from the bowl rim while the updated fingers hold it through lift onset.',
      panel: 'Historical WSP panel', seed: 829209
    },
    {
      id: 's08', task: 'S08', title: 'Pick up the black bowl next to the plate and place it on the plate',
      method: 'WSP', beforeRound: 'R1', afterRound: 'R2', moment: 3.55,
      story: 'Compare the path of the black bowl as the gripper brings it toward the target plate and lowers it.',
      panel: 'Historical WSP panel', seed: 835218,
      context: 'The paper’s main evaluation panel reports 100% for both rounds. This example comes from an earlier WSP confirmation panel.'
    }
  ],
  projectFilm: {
    title: 'ManiCycle',
    status: 'Project film',
    duration: 79,
    src: 'assets/film/manicycle-v10.mp4',
    poster: 'assets/film/poster.jpg',
    scenes: [
      {at: 0, label: 'Four workstations', type: 'Opening animation', image: 'assets/film/opening.jpg'},
      {at: 11, label: 'Missed bowl grasp', type: 'Initial ACT', image: 'assets/film/miss.jpg'},
      {at: 15, label: 'Editing weights', type: 'WSP visualization', image: 'assets/film/weights.jpg'},
      {at: 23, label: 'Bowl pickup', type: 'ACT vs. ACT + WSP', image: 'assets/film/bowl.jpg'},
      {at: 32.25, label: 'Cup handover', type: 'ACT vs. ACT + WSP', image: 'assets/film/cup.jpg'},
      {at: 45.5, label: 'Cube turn', type: 'Two xArm robots', image: 'assets/film/cube.jpg'},
      {at: 57.5, label: 'Coin deposit', type: 'LeRobot SO-101', image: 'assets/film/coin.jpg'},
      {at: 65, label: 'Project website', type: 'Closing animation', image: 'assets/film/closing.jpg'}
    ]
  },
  workflow: {
    versions: [
      {label: 'Quick · 5:36', src: 'assets/physical/so101-quick.mp4', poster: 'assets/physical/so101-quick.jpg', speed: '6× speed'},
      {label: 'Detailed · 14:13', src: 'assets/physical/so101-detailed.mp4', poster: 'assets/physical/so101-detailed.jpg', speed: '1–5× speed'}
    ],
    chapters: [
      {label: 'Initial deployment', at: [0, 0]},
      {label: 'Transfer speed and grasp tests', at: [10.3, 46.367]},
      {label: 'Pickup alignment', at: [34.3, 118.4]},
      {label: 'WSP slot entry tests', at: [47.5, 158.033]},
      {label: 'Repeated hybrid runs', at: [91.333, 289.467]},
      {label: 'Fine-tuned ACT', at: [118.367, 343.533]},
      {label: 'First WSP edit', at: [130.967, 381.3]},
      {label: 'Second WSP edit', at: [148.833, 434.9]},
      {label: 'Five validation runs', at: [151.433, 442.667]},
      {label: 'Three-policy comparison', at: [181.9, 534.067]},
      {label: 'Original ACT deposit', at: [207.8, 613.033]},
      {label: 'WSP ACT deposit', at: [214.3, 639.1]},
      {label: 'Fine-tuned ACT deposit', at: [246.633, 717.067]},
      {label: 'Slot alignment and WSP recovery', at: [268.433, 760.633]},
      {label: 'Repeated pickup tests', at: [281.9, 787.6]},
      {label: 'Final comparison trials', at: [308.467, 819.5]}
    ]
  },
  physicalPairs: [
    {
      label: 'Cup handover', task: 'cup-handover', name: 'cup', cues: [42, 36],
      captions: ['The receiving gripper loses the cup as the first gripper lets go.',
                 'The second gripper holds the cup through the transfer and lowers it to the table.']
    },
    {
      label: 'Bowl placement', task: 'bowl-placement-reset', name: 'bowl', cues: [10, 30],
      captions: ['The fingers miss the rim and the gripper lifts away empty.',
                 'The gripper lifts the bowl over the plate. This clip ends before release.']
    }
  ],
  hardwareDemos: [
    {
      id: 'cup-handover', label: 'Cup handover', setup: 'Dual xArm grippers', featured: true,
      src: 'assets/media/cup-handover.mp4', poster: 'assets/media/cup-handover.jpg',
      moments: [{at: 29, label: 'Handover'}, {at: 55, label: 'Set down'}],
      goal: 'The WSP-edited policy transfers the cup from the left arm to the right and sets it down.'
    },
    {
      id: 'cube-turn', label: 'Cube turn and reset', setup: 'Dual xArm grippers', featured: true,
      src: 'assets/media/cube-turn.mp4', poster: 'assets/media/cube-turn.jpg',
      moments: [{at: 210, label: 'Face turn'}, {at: 495, label: 'Reset'}],
      goal: 'Two grippers execute a cube face-turn sequence and then reset the cube. The resulting cube state remains unverified.'
    },
    {
      id: 'bowl-placement-reset', label: 'Bowl placement and reset', setup: 'Single xArm gripper', featured: true,
      src: 'assets/media/bowl-placement-reset.mp4', poster: 'assets/media/bowl-placement-reset.jpg',
      moments: [{at: 32, label: 'Place bowl'}, {at: 82, label: 'Reset bowl and plate'}],
      goal: 'An ACT policy places the bowl on the plate. The bowl and plate resets complete, then a collision check stops the arm on its return to standby.'
    },
    {
      id: 'so101', label: 'SO-101 coin deposit', setup: 'LeRobot', featured: true,
      src: 'assets/physical/so101.mp4', poster: 'assets/physical/so101.jpg',
      moments: [{at: 6, label: 'Pick up coin'}, {at: 20, label: 'Insert'}, {at: 27, label: 'Return'}],
      goal: 'In trial 07C, the WSP-edited policy inserts a coin into the slot. A script returns the empty gripper.'
    }
  ],
  // Per-task percentages from the paper table. The overall chart pools starts across tasks.
  liberoTasks: [
    {id: 'L09', label: 'Black bowl onto the plate', manicycle: [75.00, 100.00, 100.00], cap: [0.00, 90.00, 90.00]},
    {id: 'L13', label: 'Front bowl onto the plate', manicycle: [30.00, 60.00, 70.00], cap: [0.00, 5.00, 5.00]},
    {id: 'L19', label: 'Moka pot onto the stove', manicycle: [29.17, 41.67, 62.50], cap: [20.83, 20.83, 20.83]},
    {id: 'L21', label: 'Turn on stove and place pan', manicycle: [60.00, 75.00, 85.00], cap: [0.00, 0.00, 0.00]},
    {id: 'L37', label: 'Bowl to the right of the plate', manicycle: [65.00, 80.00, 85.00], cap: [80.00, 80.00, 80.00]},
    {id: 'L38', label: 'Right moka pot onto the stove', manicycle: [66.67, 80.00, 86.67], cap: [10.00, 16.67, 83.33]},
    {id: 'L39', label: 'Turn off the stove', manicycle: [5.00, 55.00, 60.00], cap: [5.00, 5.00, 5.00]},
    {id: 'L42', label: 'Frying pan under the shelf', manicycle: [96.67, 93.33, 93.33], cap: [6.67, 6.67, 43.33]},
    {id: 'L43', label: 'White bowl onto the cabinet', manicycle: [85.00, 90.00, 90.00], cap: [10.00, 0.00, 70.00]},
    {id: 'L49', label: 'Tomato sauce into the basket', manicycle: [30.00, 50.00, 65.00], cap: [0.00, 0.00, 100.00]},
    {id: 'L51', label: 'Butter into the basket', manicycle: [65.00, 85.00, 85.00], cap: [20.00, 100.00, 100.00]},
    {id: 'L58', label: 'Ketchup into the tray', manicycle: [80.00, 90.00, 90.00], cap: [20.00, 75.00, 75.00]},
    {id: 'L60', label: 'Left bowl into the tray', manicycle: [95.00, 95.00, 95.00], cap: [0.00, 80.00, 80.00]},
    {id: 'L69', label: 'Pudding to the left of the plate', manicycle: [65.00, 85.00, 85.00], cap: [20.00, 20.00, 25.00]},
    {id: 'L85', label: 'White mug placement', manicycle: [60.00, 70.00, 85.00], cap: [55.00, 55.00, 55.00]},
    {id: 'S02', label: 'Center bowl onto the plate', manicycle: [70.83, 95.83, 95.83], cap: [0.00, 58.33, 62.50]},
    {id: 'S08', label: 'Bowl beside the plate', manicycle: [100.00, 100.00, 100.00], cap: [0.00, 100.00, 100.00]}
  ],
  paperMaterials: [],
  results: {
    libero: {
      scope: '17 tasks · 372 paired starts',
      title: 'Two rounds of updates in LIBERO',
      description: 'The second update added 19 net successes (+5.11 percentage points).',
      note: 'R1 is the baseline. R2 and R3 show results after each update.',
      labels: ['R1', 'R2', 'R3'],
      colors: ['#75f4c5', '#aca8ff'],
      series: [
        {name: 'ManiCycle', values: [64.52, 79.57, 84.68], count: ['240/372', '296/372', '315/372']},
        {name: 'CaP', values: [13.98, 40.86, 58.87], count: ['52/372', '152/372', '219/372']}
      ],
      type: 'line'
    },
    so101: coinDepositResults(),
    hardware: {
      scope: '13 paired starts per task',
      title: 'WSP on xArm robots',
      description: 'Preliminary matched trials compare initial ACT with the WSP-edited policy.',
      note: 'A handover counts only if the robot sets the cup down securely.',
      labels: ['Cup handover', 'Bowl placement'],
      colors: ['#aca8ff', '#75f4c5'],
      series: [
        {name: 'Initial ACT', values: [15.38, 69.23], count: ['2/13', '9/13']},
        {name: 'WSP-edited', values: [76.92, 84.62], count: ['10/13', '11/13']}
      ],
      type: 'bar'
    }
  }
};
