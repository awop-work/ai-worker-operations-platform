# test-audit-runner-batch-049 実行Summary

- Task: test-audit-runner-batch-049
- Worker: slot-3
- Attempt: 500369e0-2ad6-45e7-b966-462be787b964
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T19:53:05.015Z

## 実行結果

独立した静的監査の結果、対象はテスト宣言21件、Node testの実行時登録21件。主分類はA=21、B=0、C=0、D=0、E=0、F=0、U=0。ループはすべてテスト本体内にあり、追加のテスト登録ではない。実行状態とテスト価値は別軸で重なり得る。CIの実行経路は確認したが、実際の実行結果は未確認。

## 変更Path

- なし

## 検証

- 静的確認: package.json、tsconfig.test.json、.github/workflows/ci.yml、対象テスト、scanner実装、関連要件・Ticket: 21宣言とCI収集経路を確認。テスト・実装の実行は契約により行っていない。

## Findings

- 報告（未検証）: 根拠: spec/requirements/09-interface-and-artifacts.md:222-228 は選択済み内容のみの送信前検査、検出・検査不能時の隔離と送信禁止、Queue待機を要求。spec/implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-09-C0-secret-scan-quarantine.md:43-52 は未検査・検出・失敗のfail-closedと異常検査を受入条件とする。
- 報告（未検証）: 実行経路: runner/package.json:21-22 と runner/tsconfig.test.json:7 で対象をコンパイル・unit globに収集し、runner/.github/workflows/ci.yml:72-76 で実行。PRまたはmainへのpushでジョブが起動し、先行ステップ成功と利用可能なself-hosted macOS ARM64 runnerが前提。対象にskipや条件付き登録はなく、実行不能とするDの根拠はない。
- 報告（未検証）: 以下の行番号はすべて runner/tests/unit/awop-09-09-secret-scan-quarantine.test.ts。Aは監査した証拠上の固有の重要な検出目的を示し、全リポジトリ中の数学的な唯一性を保証するものではない。B/Eに必要な同じ入力境界・結果・故障を網羅する代替は確認していない。
- 報告（未検証）: 56 A: body中Bearerとmetadata中AWS形式を同時に検出し、BLOCKED、送信なし、隔離と両formatを検証。選択済み二領域での検出とfail-closed。
- 報告（未検証）: 90 A: 安全なbodyをPASSED後に送信し、送信callbackによるバイト変更が返却scanのbodyに影響しないこと、隔離なしを検証。
- 報告（未検証）: 115 A: detector例外でDETECTOR_FAILED、隔離、送信禁止。
- 報告（未検証）: 142 A: Queue拒否でQUEUE_FAILED、PASSEDにならず送信禁止。
- 報告（未検証）: 165 A: repositoryという許可外入力フィールドをINVALID_INPUTとしてQueue投入前に拒否。
- 報告（未検証）: 180 A: 循環metadataをINVALID_INPUTとしてQueue投入前に拒否し、隔離も行わない。165とは不正入力境界が異なる。
- 報告（未検証）: 192 A: scanAndSendの送信callback例外をSEND_FAILED/PASSED、Queue例外をBLOCKED/QUEUE_FAILEDと区別し、例外文字列を結果に含めない。
- 報告（未検証）: 211 A: detectorと隔離storeがともに失敗してもQUARANTINE_FAILED、未隔離、送信禁止、双方の例外非開示。
- 報告（未検証）: 227 A: 実際のSecret検出後に隔離storeが失敗しても送信禁止で、Secretと例外を結果に含めない。211のdetector失敗経路とは異なる。
- 報告（未検証）: 246 A: 1登録内でQueue偽結果 [undefined, null, {kind: SENT, sent: true}] の3反復。scanはFAILED/DETECTOR_FAILED、scanAndSendは隔離してBLOCKED、送信回数0。
- 報告（未検証）: 264 A: 1登録内で発行済みproofのbody、metadata、artifactIdを各変更した3反復と別scannerの1検査。すべてINVALID_INPUTで送信なし、Queueへの追加投入もなし。
- 報告（未検証）: 286 A: Queueがコピーした正規proofと呼出側のコピーを受け入れ、変更proof・proofなし偽造を拒否、以前のscan結果の再代入をFAILEDとし、送信1回を確認。264と一部重複するが正規コピーと古い結果の代入は独自。
- 報告（未検証）: 315 A: 1登録内でQueue挙動 [not-run, reject, malformed, throw, accepted] の5反復。operation未実行または事前拒否は認可false、実行後の不正応答や例外はtrue、遅延operationはfalse。注意: ここで検証するのは公開authorizeScopeのoperation実行有無であり、不正応答や事後例外を全面拒否する主張ではない。
- 報告（未検証）: 337 A: 既にPASSEDのproofでsendScanned時にQueueがoperationを実行せず不正結果を返すとQUEUE_FAILED、送信なし。
- 報告（未検証）: 358 A: scanの非同期detector完了前にQueueが返った場合、BLOCKEDとなり、detector解放後も送信されない。
- 報告（未検証）: 380 A: Queueが返却前にPASSED proofのbodyを変更するとFAILED/DETECTOR_FAILEDとして隔離。
- 報告（未検証）: 401 A: sendScannedで送信callback例外とQueue拒否をSEND_FAILED/QUEUE_FAILEDに区別し、callbackは1回、隔離なし、例外非開示。192はscanAndSendの別経路。
- 報告（未検証）: 427 A: 1登録内で method [scanAndSend, sendScanned] × response [copy, malformed, throw] の6反復。送信完了後にQueue応答が壊れてもSENT・応答保持・送信1回・例外非開示。
- 報告（未検証）: 463 A: 1登録内で method [scanAndSend, sendScanned] × behavior [not-run, failed-copy, failed-malformed, failed-throw] の8反復。未実行または送信失敗をQueueが成功に偽装できず、送信回数と例外非開示を確認。not-runではkind自体は検証していない。
- 報告（未検証）: 502 A: 1登録内で method [scanAndSend, sendScanned] の2反復。Queueがoperationを二重実行し送信中に先に返っても、結果は送信完了まで待ち、実送信は1回。
- 報告（未検証）: 546 A: 完了済みscanAndSendのQueueが返却scan内のproof bodyを変更しても、SENTの返却scanは元のbodyを保持。380は送信前scanの異なる境界。
- 報告（未検証）: 対象のループ反復総数は明示された3+3+5+6+8+2=27、別scanner検査を含む追加検査や複数assertionは独立したNode test登録ではない。途中のassertion失敗時は後続反復が実行されない。
- 報告（未検証）: runner/.git/refs/heads/main の参照値は提示baseline ceec19caf5a86c11c8bd5c9709473338aa5586ae と一致。未コミット差分の現時点での独立検証はしておらず、提示された開始時ステータスはclean。

## Follow-up

- なし
