# Estructura del Add-on de Minecraft Bedrock

Un add-on de Bedrock siempre tiene DOS partes:

## 📁 behavior_pack/  → La lógica del mod
| Carpeta | Para qué sirve |
|---------|----------------|
| `entities/` | Comportamiento de mobs/criaturas (IA, ataques, drops) |
| `items/` | Definición de ítems nuevos |
| `blocks/` | Definición de bloques nuevos |
| `recipes/` | Recetas de crafteo |
| `scripts/` | Scripts en JavaScript (GameTest API) |
| `functions/` | Comandos `.mcfunction` |
| `loot_tables/` | Qué sueltan los mobs al morir |
| `trading/` | Trades de villagers |

## 📁 resource_pack/  → Las texturas y sonidos
| Carpeta | Para qué sirve |
|---------|----------------|
| `textures/items/` | Imágenes PNG de los ítems (16x16 px) |
| `textures/blocks/` | Imágenes PNG de los bloques |
| `textures/entity/` | Skin/textura de los mobs |
| `models/entity/` | Modelo 3D de los mobs (archivo .json de Blockbench) |
| `animations/` | Animaciones de los mobs |
| `sounds/` | Sonidos del mod |
| `texts/` | Nombres de ítems/bloques en cada idioma |
| `render_controllers/` | Controla cómo se renderiza una entidad |
| `entity/` | Conecta el modelo, textura y animaciones de un mob |

## Reglas importantes
- Cada ítem/mob/bloque necesita archivos en **ambos** packs
- Los identificadores siguen el formato `namespace:nombre` (ej: `mimod:espada_fuego`)
- Los UUIDs en manifest.json deben ser únicos — nunca los copies de otro mod
- Las texturas de ítems deben ser PNG de **16x16 píxeles**

## Cómo instalarlo en Minecraft

**Windows:**
1. Copia `behavior_pack` a: `%LOCALAPPDATA%\Packages\Microsoft.MinecraftUWP_8wekyb3d8bbwe\LocalState\games\com.mojang\behavior_packs\`
2. Copia `resource_pack` a: `%LOCALAPPDATA%\Packages\Microsoft.MinecraftUWP_8wekyb3d8bbwe\LocalState\games\com.mojang\resource_packs\`

**Android:**
1. Copia `behavior_pack` a: `/games/com.mojang/behavior_packs/`
2. Copia `resource_pack` a: `/games/com.mojang/resource_packs/`

3. En el mundo: Configuración → Packs de comportamiento → activa el tuyo
