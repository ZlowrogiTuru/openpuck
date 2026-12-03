# Phase 5 — Prototyp trybu BLE w OpenPuck dla kontrolera Xbox Series X|S 1914

**Gathered:** 2026-12-02
**Status:** Ready for planning

<domain>

## Phase Boundary

Prototyp zapasowego połączenia BLE z Xbox Series X|S 1914, z wejściem USB do Linuksa i jednoczesną obsługą Steam Controllera po RF.

</domain>

<decisions>

## Implementation Decisions

- **D-01:** Tryb BLE wybiera się w konfiguratorze OpenPuck. Zmiana może wymagać restartu odbiornika.
- **D-02:** Warunek ukończenia to dwa pady BLE i jeden Steam Controller po RF działające jednocześnie, widoczne w Linuksie jako osobne kontrolery. Xbox Series X|S 1914 jest padem referencyjnym. Pierwszą próbę można przeprowadzić z jednym padem. Współbieżność zastępuje założenie fazy 4 o rozdzieleniu BLE i Steam RF.
- **D-03:** Konfigurator otwiera okno parowania i pozwala usunąć zapisane parowanie BLE. Najpierw należy wdrożyć obsługę w konfiguratorze. Fizyczny przycisk jest ostatecznością, bo wymaga lutowania.
- **D-04:** Xbox Wireless ma pierwszeństwo jako sposób używania pada Xbox. BLE jest opcją zapasową. Przełączanie między Xbox Wireless a Bluetooth bez ponownego parowania nie jest kryterium odbioru fazy.
- **D-05:** Zapisane pady BLE mają wznawiać połączenie po odłączeniu OpenPucka od USB. Zachować zapisane parowania Steam oraz zweryfikować niezależność ich usuwania od parowań BLE.
- **D-06:** Punktem wyjścia jest posiadana płytka z OpenPuckiem. Ustalić jej model i konfigurację kompilacji. Dostępne są również ESP32 i RP2040. Zweryfikować warianty tych płytek przed oceną ich przydatności. Ustalić na etapie planowania, jakie dwa pady BLE będą dostępne do testu.

</decisions>

<canonical_refs>

## Canonical References

- `.planning/ROADMAP.md` — wpis fazy 5 i zależność od fazy 4.
- `.planning/phases/04-replacement-receiver-designs-and-openpuck-bluetooth/04-FEASIBILITY.md` — ograniczenia współdzielenia radia, raporty USB z Share, neutralizacja wejścia po utracie łącza oraz procedura sprzętowa do dostosowania do trzech kontrolerów i dostępnej płytki.
- `.planning/phases/03-xbox-wireless-receiver-replacement/03-FEASIBILITY.md` — osobna ścieżka odbiornika Xbox Wireless.
- `docs/PROTOCOL.md` — obsługa radia Steam Controllera.

</canonical_refs>

<code_context>

## Existing Code Insights

- `OpenPuck/OpenPuck.ino` inicjuje radio, USB i tryb odbiornika. `OpenPuck/radio.cpp` bezpośrednio steruje radiem, a `OpenPuck/rf_link.cpp` obsługuje Steam RF. Sprawdzenie współbieżności jest pierwszym ryzykiem technicznym.
- `OpenPuck/mode_dinput.cpp` i `OpenPuck/triton.h` dostarczają punktów odniesienia dla osobnych wejść USB HID. Procedura fazy 4 obejmuje przycisk Share, osie, spusty i neutralny stan po utracie połączenia.
- `docs/index.html`, `OpenPuck/webusb_config.cpp` i `OpenPuck/bonds.cpp` to istniejące punkty integracji konfiguratora, parowania i zapisanych parowań Steam.
- `OpenPuck/board_config.h` i `Makefile` opisują konfiguracje sprzętowe.

</code_context>

<deferred>

## Deferred Ideas

Fizyczne sterowanie parowaniem rozważyć na końcu, jeśli okaże się potrzebne. Rozwój odbiornika Xbox Wireless pozostaje osobną ścieżką.

## Ustalenia do checkpointu 05-01

- Użytkownik potwierdził, że OpenPuck działa na firmware użytym do naprawy kopiowania parowań. Zapis fazy 1 identyfikuje obraz testowy jako v23 z implementacji `72547f9`, a plan stanowiska wskazuje `make build` (`adafruit:nrf52:feather52840`). Ten obraz jest punktem odniesienia do powrotu przed testami BLE.
- Przyjmujemy wynik testu Steam RF z fazy 1. Na Linuksie potwierdzono ponowne połączenie i wejście przycisków po fizycznym odłączeniu OpenPucka bez ponownego parowania.
- Zdjęcia pokazują opakowanie oznaczone `TS2137Y-S3-Zero` / `ESP32-S3-Zero` i płytkę z RP2040 oraz wtykiem USB-A. Zdjęcia nie zawierają etykiet padów.
- Użytkownik potwierdził, że oba pady to Xbox Series X|S, model 1914, i że oba po połączeniu przez Bluetooth rejestrowały przyciski w Linuksie. Linux odczytał przez USB (`045e:0b12`) `bcdDevice = 5.0d` dla każdego pada. Pełne wersje z Akcesoriów Xbox nie zostały odczytane.

</deferred>
