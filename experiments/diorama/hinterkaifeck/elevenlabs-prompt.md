# Hinterkaifeck — ElevenLabs narrator prompt

## 1. สร้างเสียง (Voice Design)

ไปที่ **Voices → Create a Voice → Voice Design** แล้ววาง prompt นี้ (ภาษาอังกฤษจะได้ผลดีที่สุด):

```
A professional true-crime documentary narrator, male, late 30s to 40s, American accent with a neutral,
cinematic tone. Warm, low-mid baritone with a slightly husky, intimate texture, recorded close to the
microphone in a quiet studio. He tells the story like he is leaning in to tell you a secret: controlled,
gripping and suspenseful, never sleepy and never theatrical. Natural breaths, real pauses, subtle
emphasis on key words, and he drops to an almost-whisper on the most chilling lines. Clear diction,
human and unpolished in a good way, like a top podcast storyteller, not an announcer or audiobook reader.
```

- **Text to preview** (ใส่ตอนสร้าง เพื่อฟังว่าใช่ไหม):
  `In late March, he found footprints in the snow, leading from the forest to the house. But none... leading back.`
- กด Generate 3 แบบ แล้วเลือกตัวที่ **ไม่ราบเรียบ** และมีน้ำหนักลงท้ายประโยคดีที่สุด แล้วกด Save

**ถ้าอยากได้ตัวเลือกเผื่อ:** ลองแบบผู้หญิงด้วย โดยเปลี่ยนต้น prompt เป็น
`A professional true-crime documentary narrator, female, mid 30s, American accent, low and slightly smoky voice...`
(ที่เหลือเหมือนเดิม)

**หรือหาใน Voice Library:** ค้นคำว่า `true crime`, `documentary narrator`, `storyteller`, `deep calm narration`
แล้วกรอง Use case = *Narrative & Story* / *Documentary*

---

## 2. ตั้งค่าตอนสร้างเสียงพูด

**แนะนำ: Model = Eleven v3** (ใช้แท็กอารมณ์ในวงเล็บ [ ] ได้ และให้น้ำเสียงเป็นธรรมชาติที่สุด)
- Stability: **Natural** (ถ้าเสียงเพี้ยน/เว่อร์เกินไป ค่อยขยับเป็น Robust)

ถ้าใช้ **Eleven Multilingual v2** แทน (แท็กในวงเล็บจะไม่ทำงาน ให้ลบออก):
- Stability **35–40%** · Similarity **75%** · Style exaggeration **35–45%** · Speaker boost **เปิด** · Speed **1.0**

---

## 3. สคริปต์ (สร้างทีละบรรทัด ไฟล์ละบรรทัด)

สร้าง **ทีละบรรทัด** แล้ว **ตั้งชื่อไฟล์ตาม ID** (l1.mp3 … l15.mp3) จะได้เลือก take ที่ดีที่สุดของแต่ละบรรทัดได้ และผมเอาไปจูนเข้ากับภาพได้ง่าย
ถ้าบรรทัดไหนยังไม่ได้อารมณ์ กด Regenerate 2–3 รอบแล้วเลือก

เวลาในวงเล็บคือความยาวที่ภาพตอนนี้รองรับ **ไม่ต้องเป๊ะ** ยาวหรือสั้นกว่าได้ ±30% ระบบจะขยับภาพตามเสียงให้เอง

| ID | อารมณ์/จังหวะ | ข้อความ (วางใน ElevenLabs) | ~วินาที |
|---|---|---|---|
| l1 | เปิดเรื่อง เงียบ ลึกลับ ชวนฟัง | `[calm, mysterious] March, nineteen twenty-two. [short pause] A lonely farm in Bavaria... called Hinterkaifeck.` | 5 |
| l2 | เล่าธรรมดา อบอุ่น (ให้รู้สึกว่าครอบครัวปกติ) | `[warm, matter-of-fact] Andreas Gruber lived here with his wife, his widowed daughter, and her two young children.` | 5.5 |
| l3 | เริ่มแปลก เร่งขึ้นนิด สงสัย | `[curious, building tension] In late March, he found footprints in the snow... leading from the forest, to the house.` | 5 |
| l4 | หยุดก่อนพูด ลงเสียงต่ำ หนัก | `[pause] [low, ominous] But none... leading back.` | 1.5 |
| l5 | กระซิบรู้สึกไม่ดี | `[uneasy] That week... his house keys went missing.` | 2.5 |
| l6 | ขนลุก เบาลง | `[hushed, creepy] At night, the family heard footsteps... in the attic.` | 3 |
| l7 | กลับมาเล่าปกติ แต่มีลางร้ายแฝง | `[matter-of-fact, with quiet dread] On March thirty-first, a new maid arrived at the farm.` | 3.5 |
| l8 | ค่อยๆ ไต่ความตึงเครียด เน้นทีละคำตอนท้าย | `[dark, slow build] That night, someone lured the family into the barn. [pause] One. At a time.` | 4 |
| l9 | จุดพีค เสียงต่ำสุด ช้า หนักแน่น | `[very low, grave] None of them... came back.` | 1.5 |
| l10 | เย็นชา เล่าตรงๆ ให้ช็อก | `[cold, controlled] Then the killer went into the house... and killed the maid, [pause] and the youngest child.` | 4.5 |
| l11 | สับสนปนขนลุก (ไม่อยากเชื่อ) | `[disturbed, puzzled] For days afterwards... someone kept the stove burning. Ate from the kitchen. [pause] And fed the animals.` | 6 |
| l12 | กระซิบ หลอนที่สุด | `[whispers] The killer was still living there.` | 1.5 |
| l13 | เร่งขึ้น เหมือนข่าวด่วน แล้วตกลงท้าย | `[urgent, then heavy] On April fourth, the neighbours broke in... and found all six.` | 4 |
| l14 | หักมุม ตั้งข้อสงสัย | `[puzzled, pointed] Their money... was still in the house.` | 2 |
| l15 | ปิดเรื่อง หลอน ช้า ทิ้งค้าง | `[haunting, slow] More than a hundred years later... no one knows who did it.` | 3.5 |

**เคล็ดลับให้ฟังเป็นคนจริง**
- `...` = หยุดหายใจสั้นๆ, `[pause]` = หยุดนานขึ้น. ถ้าเสียงอ่านแท็กออกมาเป็นคำ ให้ลบแท็กแล้วใช้ `...` แทน
- อยากเน้นคำไหน ใช้ตัวพิมพ์ใหญ่ได้ เช่น `None of them... came BACK.`
- **อย่า** ใส่ภาษาไทยหรือคำอธิบายอื่นในช่องข้อความ ใส่แค่ข้อความในตารางเท่านั้น
- ออกเสียงชื่อ: Hinterkaifeck = *HIN-ter-KYE-feck*, Gruber = *GROO-ber*. ถ้าอ่านผิด ลองพิมพ์ `Hinter-kai-feck`

---

## 4. ส่งกลับมา

ดาวน์โหลดเป็น **MP3 (44.1 kHz, 128 kbps ขึ้นไป)** หรือ WAV แล้วส่งไฟล์ l1–l15 มาในแชทได้เลย
ผมจะจับเวลาทีละคำให้ซับขึ้นตรงเสียง จัดจังหวะภาพและเสียงเอฟเฟกต์ให้ตรงกับเสียงพากย์ใหม่ แล้ว render v6 พร้อมทำ QC ให้
