import { describe, expect, it } from "vitest";
import materials from "../../data/materials.json";
import { CUSTOM_MATERIAL_ID, validateMaterials } from "../schema";

describe("bundled materials data", () => {
  it("passes validation", () => {
    expect(() => validateMaterials(materials)).not.toThrow();
  });

  it("has globally unique grade ids", () => {
    const ids = materials.materials.flatMap((m) => m.grades.map((g) => g.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("bundled materials.json is valid v2 data", () => {
    const file = validateMaterials(materials);
    expect(file.version).toBe(2);
    expect(file.materials.length).toBeGreaterThan(0);
  });

  it("every bundled name has both locales filled", () => {
    const file = validateMaterials(materials);
    for (const m of file.materials) {
      expect(m.name.he, `${m.id}.he`).toBeTruthy();
      expect(m.name.en, `${m.id}.en`).toBeTruthy();
      for (const g of m.grades) {
        expect(g.name.he, `${g.id}.he`).toBeTruthy();
        expect(g.name.en, `${g.id}.en`).toBeTruthy();
      }
    }
  });
});

/*
 * The product pages print these densities from the approved technical tables.
 * The calculator has to agree with them: a buyer who reads 7.90 on the 304 page
 * must not get a weight worked out from 8.00.
 */
describe("densities of the approved technical tables", () => {
  const byId = new Map(
    materials.materials.flatMap((m) => m.grades).map((g) => [g.id, g.density])
  );

  it.each([
    ["steel.st-37", 7850],
    ["steel.1018", 7870],
    ["steel.1045", 7850],
    ["steel.11smn30", 7850],
    ["steel.12l14", 7850],
    ["steel.c67", 7850],
    ["steel.st-52", 7850],
    ["steel.52100", 7800],
    ["steel.1-1730", 7850],
    ["steel.1-2080", 7700],
    ["steel.1-2083", 7800],
    ["steel.1-2085", 7650],
    ["steel.1-2210", 7800],
    ["steel.1-2312", 7850],
    ["steel.1-2316", 7700],
    ["steel.1-2344", 7800],
    ["steel.1-2367", 7830],
    ["steel.1-2379", 7700],
    ["steel.1-2436", 7700],
    ["steel.1-2510", 7850],
    ["steel.1-2550", 8000],
    ["steel.1-2714", 7800],
    ["steel.1-2721", 7850],
    ["steel.1-2738", 7800],
    ["steel.1-2767", 7850],
    ["steel.1-2842", 7850],
    ["steel.1-3247", 8000],
    ["steel.tool-steel-m2-high-speed", 8140],
    ["steel.400-hb", 7850],
    ["steel.500-hb", 7850],
    ["steel.manganese-plate", 7870],
    ["stainless.303", 7900],
    ["stainless.304", 7900],
    ["stainless.304l", 7900],
    ["stainless.316", 8000],
    ["stainless.316l", 8000],
    ["stainless.420", 7700],
    ["stainless.440c", 7700],
    ["stainless.17-4-ph", 7800],
    ["stainless.15-5-ph", 7800],
    ["stainless.13-8-mo", 7800],
    ["bronze.c93200-bearing-bronze-sae-660", 8800],
    ["bronze.c93700-bearing-bronze", 9000],
    ["titanium.gr-2", 4510],
    ["titanium.gr-5-ti-6al-4v", 4430],
  ])("%s is %i", (id, density) => {
    expect(byId.get(id)).toBe(density);
  });

  it("lists 1.2738, not the misprint 1.2378", () => {
    expect(byId.has("steel.1-2738")).toBe(true);
    expect(byId.has("steel.1-2378")).toBe(false);
  });
});

describe("validateMaterials", () => {
  const valid = {
    version: 2,
    materials: [
      { id: "steel", name: { he: "פלדה", en: "Steel" },
        grades: [{ id: "steel.a36", name: { he: "א36", en: "A36" }, density: 7850 }] },
    ],
  };

  it("accepts a well-formed file", () => {
    expect(() => validateMaterials(valid)).not.toThrow();
  });

  // The custom-density entry is synthesised into the dropdown by id. A real
  // material claiming that id would shadow it, so the collision is caught
  // here — at the data boundary — rather than showing up as a dropdown row
  // that selects the wrong thing.
  it("rejects a material using the reserved custom-density id", () => {
    const clash = {
      version: 2,
      materials: [
        { id: CUSTOM_MATERIAL_ID, name: { he: "משהו", en: "Something" },
          grades: [{ id: "x", name: { he: "א", en: "A" }, density: 7850 }] },
      ],
    };
    expect(() => validateMaterials(clash)).toThrow(/reserved/i);
  });

  it("rejects a material with no grades", () => {
    const bad = { version: 2, materials: [{ id: "x", name: { he: "X", en: "X" }, grades: [] }] };
    expect(() => validateMaterials(bad)).toThrow(/at least one grade/);
  });

  it("rejects duplicate grade ids", () => {
    const bad = {
      version: 2,
      materials: [
        { id: "a", name: { he: "א", en: "A" }, grades: [{ id: "dup", name: { he: "1", en: "1" }, density: 1000 }] },
        { id: "b", name: { he: "ב", en: "B" }, grades: [{ id: "dup", name: { he: "2", en: "2" }, density: 2000 }] },
      ],
    };
    expect(() => validateMaterials(bad)).toThrow(/duplicate grade id/i);
  });

  it("rejects a non-positive density", () => {
    const bad = {
      version: 2,
      materials: [
        { id: "a", name: { he: "א", en: "A" }, grades: [{ id: "a.x", name: { he: "X", en: "X" }, density: 0 }] },
      ],
    };
    expect(() => validateMaterials(bad)).toThrow(/density/i);
  });

  it("rejects a plain-string material name", () => {
    expect(() =>
      validateMaterials({
        version: 2,
        materials: [
          { id: "steel", name: "Steel",
            grades: [{ id: "steel.a", name: { he: "א", en: "A" }, density: 7850 }] },
        ],
      })
    ).toThrow(/steel.*name.*he.*en/i);
  });

  it("rejects a name missing the he locale", () => {
    expect(() =>
      validateMaterials({
        version: 2,
        materials: [
          { id: "steel", name: { en: "Steel" },
            grades: [{ id: "steel.a", name: { he: "א", en: "A" }, density: 7850 }] },
        ],
      })
    ).toThrow(/steel/);
  });

  it("rejects an empty translation", () => {
    expect(() =>
      validateMaterials({
        version: 2,
        materials: [
          { id: "steel", name: { he: "", en: "Steel" },
            grades: [{ id: "steel.a", name: { he: "א", en: "A" }, density: 7850 }] },
        ],
      })
    ).toThrow(/steel/);
  });

  it("rejects a plain-string grade name", () => {
    expect(() =>
      validateMaterials({
        version: 2,
        materials: [
          { id: "steel", name: { he: "פלדה", en: "Steel" },
            grades: [{ id: "steel.a", name: "A", density: 7850 }] },
        ],
      })
    ).toThrow(/steel\.a/);
  });

  it("accepts a well-formed v2 file", () => {
    const file = validateMaterials({
      version: 2,
      materials: [
        { id: "steel", name: { he: "פלדה", en: "Steel" },
          grades: [{ id: "steel.a", name: { he: "פלדת פחמן", en: "Carbon Steel" }, density: 7850 }] },
      ],
    });
    expect(file.materials[0].name.he).toBe("פלדה");
  });
});
