/**
 * Belarusian in the Latin alphabet. The pairs are the spellings of the
 * traditional łacinka; they follow the converter of the author's
 * belarus-science-portal project, so the two write the same words the same way.
 *
 * Taken from the Premiere repository (see upstream.json). Its test of the
 * README banner is left out: the banner belongs to that repository.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { lacinka, latinMessages } from "../src/i18n/lacinka.ts";

const each = (pairs: Array<[string, string]>) => {
  for (const [cyrillic, latin] of pairs) assert.equal(lacinka(cyrillic), latin, cyrillic);
};

test("letters: hard and soft «л», iotated vowels, digraphs", () => {
  each([
    ["мала", "mała"], ["лес", "les"], ["людзі", "ludzi"], ["поле", "pole"], ["соль", "sol"], ["вольля", "volla"], ["вяселле", "viasielle"], ["балванка", "bałvanka"],
    ["Еўропа", "Jeŭropa"], ["ёсьць", "jość"], ["мая", "maja"], ["сям’я", "siamja"], ["аб'ект", "abjekt"], ["бяда", "biada"], ["нёс", "nios"], ["уюн", "ujun"], ["ўезд", "ŭjezd"], ["бульён", "buljon"], ["Ільіч", "Iljič"],
    ["сьвет", "śviet"], ["зьмена", "źmiena"], ["дзень", "dzień"], ["быць", "być"], ["дзьверы", "dźviery"],
    ["хата", "chata"], ["гара", "hara"], ["ґанак", "ganak"], ["джала", "džała"], ["шчасьце", "ščaście"], ["чалавек", "čałaviek"], ["ёй", "joj"], ["цяпер", "ciapier"],
  ]); // prettier-ignore
});

test("the softness the official spelling does not write is restored", () => {
  each([
    ["снег", "śnieh"], ["свет", "śviet"], ["змена", "źmiena"], ["спіс", "śpis"], ["збіраць", "źbirać"], ["пасля", "paśla"], ["песня", "pieśnia"], ["здзек", "ździek"],
    ["ёсць", "jość"], ["увайсці", "uvajści"], ["прыватнасць", "pryvatnaść"], ["сцвярджаць", "śćviardžać"],
    ["дзверы", "dźviery"], ["мядзведзь", "miadźviedź"], ["цвік", "ćvik"],
    ["пытанне", "pytańnie"], ["сёння", "siońnia"], ["жыццё", "žyćcio"], ["калоссе", "kałośsie"], ["суддзя", "sudździa"], ["стагоддзе", "stahodździe"], ["СТАГОДДЗЕ", "STAHODŹDZIE"],
    ["з’яўляецца", "źjaŭlajecca"], ["раз'езд", "raźjezd"],
    // No softness: a hard consonant follows, or г/к/х, or a prefix stands before «дз».
    ["слова", "słova"], ["звычка", "zvyčka"], ["скінуць", "skinuć"], ["згінуць", "zhinuć"], ["схіл", "schił"], ["Ганна", "Hanna"], ["аддзел", "addzieł"], ["адзнака", "adznaka"], ["расстаўлены", "rasstaŭleny"], ["цвынтар", "cvyntar"],
  ]); // prettier-ignore
  for (const [classic, official] of [["сьнежня", "снежня"], ["зьвязаныя зь імі", "звязаныя з імі"], ["жыцьцё", "жыццё"], ["стагодзьдзе", "стагоддзе"], ["зьяўляюцца", "з’яўляюцца"]]) {
    assert.equal(lacinka(official), lacinka(classic), official);
  }
});

test("a preposition softens before a soft start of the next word", () => {
  each([
    ["з беларускай", "ź biełaruskaj"], ["з імі", "ź imi"], ["З лесу", "Ź lesu"], ["з дзвюх", "ź dźviuch"], ["без імя", "bieź imia"], ["праз снег", "praź śnieh"],
    ["з мовы", "z movy"], ["з гісторыі", "z historyi"], ["з кім", "z kim"], ["раз і назаўсёды", "raz i nazaŭsiody"], ["з", "z"],
  ]); // prettier-ignore
});

test("capitals, and everything that is not Cyrillic, stay what they are", () => {
  each([
    ["Хто гаворыць", "Chto havoryć"], ["ХТО", "CHTO"], ["Яна", "Jana"], ["Што рэзаць", "Što rezać"], ["Шматкамерны кліп", "Šmatkamierny klip"],
    ["Адкрыйце секвенцыю ў Premiere Pro 27.1.", "Adkryjcie siekviencyju ŭ Premiere Pro 27.1."],
    ["<b>Змантаваць</b>: 960 разрэзаў · $29", "<b>Zmantavać</b>: 960 razrezaŭ · $29"],
    ["", ""],
  ]); // prettier-ignore
});

test("a dictionary in łacinka keeps the names it is given and the plural of the number", () => {
  const cyrillic = {
    plain: "Тонкія налады",
    nested: { one: "Спакойны", two: "Жвавы" },
    named: (count: number, name: string) => `У «${name}» дададзена маркераў: ${count}.`,
    counted: (count: number) => `${count} ${count === 1 ? "склейка" : "склеек"}`,
    spoken: "Мова: беларуская",
  };
  const latin = latinMessages(cyrillic, { spoken: "Mova: biełaruskaja (łacinka)" });
  assert.equal(latin.plain, "Tonkija nałady");
  assert.deepEqual(latin.nested, { one: "Spakojny", two: "Žvavy" });
  assert.equal(latin.named(7, "Падкаст з гасцямі"), "U «Падкаст з гасцямі» dadadziena markieraŭ: 7.", "a name in Cyrillic is a name, not a word to convert");
  assert.equal(latin.named(7, "Podcast"), "U «Podcast» dadadziena markieraŭ: 7.");
  assert.equal(latin.counted(1), "1 sklejka");
  assert.equal(latin.counted(5), "5 sklejek");
  assert.equal(latin.spoken, "Mova: biełaruskaja (łacinka)");
});
