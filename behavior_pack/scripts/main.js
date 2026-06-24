import { world, ItemStack, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

// ============================================================
//  CÁMARA DE FOTOS  (API Scripts V2 - Minecraft 1.26+)
//  Flujo:
//   1. Jugador usa la cámara con papel en inventario
//   2. Se abre el menú de cámara con "Tomar Foto" o "Salir"
//   3. Al tomar foto se detecta:
//      - Entidad enfrente (zombi tiene prioridad)
//      - Aldea cercana (hay aldeanos en radio 60 bloques)
//      - Bloque enfrente (pasto, etc.)
//   4. Se consume 1 papel y se da la foto correspondiente
// ============================================================

// Mapa de bloques soportados → id del ítem foto
const BLOCK_PHOTOS = {
  "minecraft:grass_block": "mimod:foto_pasto",
  "minecraft:dirt":        "mimod:foto_pasto", // fallback cercano
};

// Mapa de entidades soportadas → id del ítem foto
const ENTITY_PHOTOS = {
  "minecraft:zombie":          "mimod:foto_zombi",
  "minecraft:husk":            "mimod:foto_zombi",
  "minecraft:zombie_villager": "mimod:foto_zombi",
};

// Entidades que indican que hay una aldea cerca
const VILLAGE_ENTITIES = [
  "minecraft:villager_v2",
  "minecraft:villager",
  "minecraft:iron_golem",
];

const VILLAGE_RADIUS = 60;   // bloques para considerar "cerca de aldea"
const RAYCAST_DISTANCE = 12; // bloques de alcance de la cámara

// ── Evento principal ─────────────────────────────────────────
world.afterEvents.itemUse.subscribe((event) => {
  const player = event.source;
  const item   = event.itemStack;

  if (!item || item.typeId !== "mimod:camara") return;

  // Verificar papel
  const inv = player.getComponent("minecraft:inventory");
  if (!inv) return;
  const inventory = inv.container;
  const paperSlot = findItem(inventory, "minecraft:paper");

  if (paperSlot === -1) {
    player.onScreenDisplay.setActionBar("§c¡Necesitas papel para tomar una foto!");
    return;
  }

  // Esperar un instante (el jugador sigue "ocupado" justo al usar el ítem)
  // y luego abrir el menú. Sin esto, el formulario no se muestra.
  system.runTimeout(() => {
    openCameraMenu(player);
  }, 10);
});

// ── Menú de cámara ───────────────────────────────────────────
function openCameraMenu(player) {
  // Re-verificar papel por si cambió
  const inv = player.getComponent("minecraft:inventory");
  if (!inv) return;
  const inventory = inv.container;
  const paperSlot = findItem(inventory, "minecraft:paper");
  if (paperSlot === -1) {
    player.onScreenDisplay.setActionBar("§c¡Necesitas papel para tomar una foto!");
    return;
  }

  // Detectar qué hay en escena ANTES de mostrar el menú
  const scene = detectScene(player);

  const form = new ActionFormData()
    .title("§l§0📷 Cámara")
    .body(buildSceneDescription(scene))
    .button("§l📸 Tomar Foto")
    .button("§4✖ Salir");

  form.show(player).then((response) => {
    if (response.canceled || response.selection === 1) return;

    // Tomar foto
    const fotoId = chooseFoto(scene);

    if (!fotoId) {
      player.onScreenDisplay.setActionBar("§eNo hay nada interesante para fotografiar aquí.");
      return;
    }

    // Volver a buscar el papel (el inventario pudo cambiar mientras el menú estaba abierto)
    const slot = findItem(inventory, "minecraft:paper");
    if (slot === -1) {
      player.onScreenDisplay.setActionBar("§c¡Te quedaste sin papel!");
      return;
    }
    consumeItem(inventory, slot);

    // Dar foto
    const foto = new ItemStack(fotoId, 1);
    try { foto.setLore(buildLore(player, scene)); } catch (_) {}

    const overflow = inventory.addItem(foto);
    if (overflow) {
      player.dimension.spawnItem(foto, player.location);
      player.onScreenDisplay.setActionBar("§e¡Foto tomada! (inventario lleno, cayó al suelo)");
    } else {
      player.onScreenDisplay.setActionBar("§a¡📷 Foto tomada!");
    }
  }).catch(() => {
    // Si el jugador estaba ocupado, no pasa nada; puede volver a usar la cámara.
  });
}

// ── Detección de escena ──────────────────────────────────────
function detectScene(player) {
  const scene = { entity: null, block: null, structure: null };

  // 1. Entidades enfrente (prioridad)
  try {
    const entityHits = player.getEntitiesFromViewDirection({ maxDistance: RAYCAST_DISTANCE });
    for (const hit of entityHits) {
      const id = hit.entity?.typeId;
      if (id && ENTITY_PHOTOS[id]) { scene.entity = id; break; }
    }
  } catch (_) {}

  // 2. Bloque enfrente
  try {
    const blockHit = player.getBlockFromViewDirection({ maxDistance: RAYCAST_DISTANCE });
    if (blockHit?.block) scene.block = blockHit.block.typeId;
  } catch (_) {}

  // 3. Aldea cercana (hay aldeanos / golems de hierro alrededor)
  try {
    const nearby = player.dimension.getEntities({
      location: player.location,
      maxDistance: VILLAGE_RADIUS,
    });
    for (const e of nearby) {
      if (VILLAGE_ENTITIES.includes(e.typeId)) { scene.structure = "village"; break; }
    }
  } catch (_) {}

  return scene;
}

// ── Elegir foto según la escena ──────────────────────────────
function chooseFoto(scene) {
  // Prioridad: entidad > aldea > bloque
  if (scene.entity && ENTITY_PHOTOS[scene.entity]) return ENTITY_PHOTOS[scene.entity];
  if (scene.structure) return "mimod:foto_aldea";
  if (scene.block && BLOCK_PHOTOS[scene.block]) return BLOCK_PHOTOS[scene.block];
  return null;
}

// ── Descripción visual del menú ──────────────────────────────
function buildSceneDescription(scene) {
  const lines = ["§7Apunta y decide cuándo disparar.\n"];

  if (scene.entity) {
    const nombres = {
      "minecraft:zombie":          "Zombi",
      "minecraft:husk":            "Zombi (Husk)",
      "minecraft:zombie_villager": "Aldeano Zombi",
    };
    lines.push(`§c🎯 Entidad: §f${nombres[scene.entity] ?? scene.entity}`);
  } else {
    lines.push("§8🎯 Entidad: ninguna");
  }

  if (scene.block) {
    const nombres = {
      "minecraft:grass_block": "Bloque de Pasto",
      "minecraft:dirt":        "Tierra",
    };
    const nombre = nombres[scene.block] ?? scene.block.replace("minecraft:", "");
    lines.push(`§a■ Bloque: §f${nombre}`);
  }

  if (scene.structure) lines.push(`§6🏘 Cerca: §fAldea (≤${VILLAGE_RADIUS} bloques)`);

  return lines.join("\n");
}

// ── Lore de la foto resultante ───────────────────────────────
function buildLore(player, scene) {
  const loc = player.location;
  const x = Math.floor(loc.x);
  const y = Math.floor(loc.y);
  const z = Math.floor(loc.z);

  const dimNames = {
    "minecraft:overworld": "Overworld",
    "minecraft:nether":    "Nether",
    "minecraft:the_end":   "El End",
  };
  const dimension = dimNames[player.dimension.id] ?? player.dimension.id;

  let hora = "??:??";
  try {
    const time = world.getTimeOfDay();
    const h = Math.floor((time / 24000) * 24);
    const m = Math.floor(((time / 24000) * 24 * 60) % 60);
    hora = `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
  } catch (_) {}

  return [
    `§7📍 ${x}, ${y}, ${z}`,
    `§9🌍 ${dimension}`,
    `§e🕐 ${hora}`,
    `§8— ${player.name}`,
  ];
}

// ── Utilidades ───────────────────────────────────────────────
function findItem(container, typeId) {
  for (let i = 0; i < container.size; i++) {
    const slot = container.getItem(i);
    if (slot?.typeId === typeId) return i;
  }
  return -1;
}

function consumeItem(container, slot) {
  const item = container.getItem(slot);
  if (!item) return;
  if (item.amount > 1) {
    item.amount -= 1;
    container.setItem(slot, item);
  } else {
    container.setItem(slot, undefined);
  }
}
