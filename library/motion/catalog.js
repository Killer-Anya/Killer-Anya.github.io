// 顶部分类、参数名和时间轴读数。每类对应 models/ 下的一个文件。
const motionGroups = [
  { id: "all", names: ["All", "全部", "全部"] },
  {
    id: "wind",
    names: ["Wind", "风", "風"],
    model: windField,
    control: ["风力", "Wind strength"],
    probe: ["风力", "Wind"],
  },
  {
    id: "water",
    names: ["Water", "水", "水"],
    model: waterField,
    control: ["水势", "Flow intensity"],
    probe: ["水势", "Flow"],
  },
  {
    id: "fire",
    names: ["Fire", "火", "火"],
    model: fireField,
    control: ["扰动", "Turbulence"],
    probe: ["热度", "Heat"],
  },
  {
    id: "lightning",
    names: ["Lightning", "雷电", "雷電"],
    model: lightningField,
    control: ["曲折度", "Roughness"],
    probe: ["放电强度", "Discharge"],
  },
];

const motionCatalog = (() => {
  const definitions = [];
  function add(groupKey, kind, id, names, formula, notes) {
    const group = motionGroups.findIndex((g) => g.id === groupKey);
    const { model, control, probe, names: groupNames } = motionGroups[group];
    const [en, cn, tw] = names,
      [desc, zh, hant] = notes;
    const params = [
      { key: "a", zh: control[0], en: control[1], def: 1, min: 0.25, max: 1.65, step: 0.05, unit: "1" },
    ];
    // 雷电由路径细分决定粒子数。
    if (groupKey !== "lightning") {
      const count = { embers: 680, ripples: 7100 }[id] ?? 3750;
      params.push({
        key: "n",
        zh: "粒子数",
        en: "Particles",
        def: count,
        min: 200,
        max: 10000,
        step: 10,
        unit: "个",
      });
    }
    params.push({
      key: "seed",
      zh: "随机种子",
      en: "Seed",
      def: 47 + kind * 29 + group,
      min: 1,
      max: 65535,
      step: 1,
      unit: "整数",
    });
    const phase = groupKey === "lightning" ? 0.34 + kind : 0.135 + kind * 0.97;
    definitions.push({
      group,
      id,
      kind,
      model,
      cn,
      en,
      tw,
      formula,
      zh,
      hant,
      desc,
      params,
      phase,
      trace: true,
      probe: [...probe, "×"],
      fields: [id, ...names, ...groupNames, "Motion", "动效", "動效", "自然运动", "自然運動", ...notes],
    });
  }

  // 下方按卡片展示顺序排列。参数依次为分类、模型分支、文件名、三语名称、公式和三语说明。
  add("wind", 0, "gust", ["Gust", "阵风", "陣風"], "y = y₀ + A(t) Σ aᵢ sin(kᵢx − ωᵢt + φᵢ)", [
    "Layers of air move at different speeds. A gust bends nearby paths together, then releases them.",
    "气流分层前进，阵风让相邻的粒子轨迹一起弯曲，再逐渐舒展。",
    "氣流分層前進，陣風讓相鄰的粒子軌跡一起彎曲，再逐漸舒展。",
  ]);
  add("water", 0, "swell", ["Swell", "涌浪", "湧浪"], "y = y₀ + Σ aᵢ sin(kᵢx + lᵢz − ωᵢt)", [
    "Short waves cross a longer swell. Horizontal displacement gathers particles along the crests.",
    "短波叠加在长涌浪上，水平位移让水粒子向波峰聚集。",
    "短波疊加在長湧浪上，水平位移讓水粒子向波峰聚集。",
  ]);
  add("fire", 0, "flame", ["Flame", "燃烧", "燃燒"], "I ∝ (1 − u)¹·⁴⁸", [
    "Rising particles gather into tongues of flame. Their light fades with normalized age u.",
    "上升的粒子在扰动中汇成火舌，亮度随归一化年龄 u 衰减。",
    "上升的粒子在擾動中匯成火舌，亮度隨歸一化年齡 u 衰減。",
  ]);
  add("lightning", 0, "fork", ["Forked Bolt", "分叉闪电", "分叉閃電"], "M = (A + B)/2 + ξ · (B − A)⊥", [
    "Random midpoint offsets split the discharge into a main channel and dimmer branches. The afterglow fades exponentially.",
    "随机偏移中点，生成主放电通道和暗分支。余辉按指数衰减。",
    "隨機偏移中點，生成主放電通道和暗分支。餘輝按指數衰減。",
  ]);
  add("wind", 1, "vortex", ["Vortex", "旋风", "旋風"], "θ = θ₀ + ω(r)t − 9r", [
    "The core turns faster than the outer layers. Radial perturbations ripple through the rotating air.",
    "内层气流比外层旋转得快，径向扰动在涡旋中传播。",
    "內層氣流比外層旋轉得快，徑向擾動在渦旋中傳播。",
  ]);
  add("water", 1, "cascade", ["Cascade", "飞瀑", "飛瀑"], "y ∝ u²   ·   h ∝ v(1 − v)", [
    "Water accelerates downwards, then disperses in small ballistic arcs on impact.",
    "水流加速下落，撞击后溅起沿抛物线运动的水滴。",
    "水流加速下落，撞擊後濺起沿拋物線運動的水滴。",
  ]);
  add("fire", 1, "embers", ["Embers", "余烬", "餘燼"], "x = x₀ + A sin(5u − ωt + φ) + 0.18u²", [
    "A rising draft scatters sparks. A shared crosswind carries the cooling embers sideways.",
    "上升气流卷起火星，侧风让逐渐冷却的余烬偏移。",
    "上升氣流捲起火星，側風讓逐漸冷卻的餘燼偏移。",
  ]);
  add("lightning", 1, "arcs", ["Arc Discharge", "电弧", "電弧"], "I = Σ wᵢ E(t − τᵢ)", [
    "Several channels conduct in parallel, with a delay determined by distance along the path.",
    "多条通道并行放电，传导延迟随路径距离变化。",
    "多條通道並行放電，傳導延遲隨路徑距離變化。",
  ]);
  add("wind", 2, "shear", ["Wind Shear", "风切变", "風切變"], "Δx ∝ cos θ · exp(−0.37v²)", [
    "A shear layer rolls up along the flow. The displacement fades away from its centre.",
    "气流的剪切层顺风卷起，离中心越远，偏移越小。",
    "氣流的剪切層順風捲起，離中心越遠，偏移越小。",
  ]);
  add("water", 2, "ripples", ["Ripples", "涟漪", "漣漪"], "h ∝ exp(−2.1r) cos(26r − ωt + φ)", [
    "Ripples move out from a disturbance. Their amplitude falls with radius.",
    "扰动向外传播，水面波纹的振幅随半径增大而减小。",
    "擾動向外傳播，水面波紋的振幅隨半徑增大而減小。",
  ]);
  add("fire", 2, "plume", ["Smoke Plume", "烟羽", "煙羽"], "σ(u) = 0.018 + 0.103u", [
    "A widening plume curls upward as two oscillations bend the rising particles.",
    "烟粒上升时逐渐扩散，两种振动使烟羽不断翻卷。",
    "煙粒上升時逐漸擴散，兩種振動使煙羽不斷翻捲。",
  ]);
  add("lightning", 2, "corona", ["Corona", "电晕", "電暈"], "θⱼ = 2π(j + ξⱼ)/13", [
    "Short discharge paths spread in different directions from a common centre.",
    "多条短放电路径由中心向不同方向延伸。",
    "多條短放電路徑由中心向不同方向延伸。",
  ]);
  return definitions;
})();
