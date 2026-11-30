# test-audit-control-plane-batch-055 実行Summary

- Task: test-audit-control-plane-batch-055
- Worker: slot-1
- Attempt: 5219ef4f-e2ee-42e1-a50a-e759f5d5ce7b
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:46:05.112Z

## 実行結果

静的な独立監査。対象3ファイルには test 呼び出しの記述が18箇所あり、通常の登録は20ケース（map-read-api 13、repository-setup-projection 3、repository-view 4）。主分類は A 20、B/C/D/E/F/U 0。各ケースの複数検証と登録時展開を下記に記す。A は重要な境界やフローを保持する暫定判断であり、リポジトリ全体で同一検出の別テストが存在しないことの証明ではない。実行状態と検出価値は重複し得るため別々に評価した。テストは実行していない。

## 変更Path

- なし

## 検証

- テスト実行なし（契約で禁止）: 静的に対象の全宣言、ループ、CI実行経路と関連要件を確認。テスト成功・実CI実行・現HEADは未検証。

## Findings

- 報告（未検証）: 要件根拠: spec の requirements/08-maps.md:132-134 はRepository単位の表示と閲覧権限を規定し、requirements/03-request-contract.md:86-90 は同一Snapshot・世代の確定Evidence保持と未確定情報の非昇格を規定する。requirements/09-interface-and-artifacts.md:97 は進捗・Draft・期限切れの区別を規定する。
- 報告（未検証）: CIの静的経路: .github/workflows/ci.yml:3-5,33-39 のPR／手動 check は npm run check を呼び、package.json:51-53 のコンパイル後に test:run:regular を実行する。tsconfig.control-plane-tests.json:77 は3ファイルを含む。scripts/quality/run-compiled-tests.ts:44-60,81-86,98-110,119-125 は .test.js を発見し実行する。scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外対象は tests/integration 配下なので対象3ファイルは除外されない。ビルド・先行チェック成功等が前提で、実CIの成否や実行履歴は未確認。3ファイルに skip 指定は見当たらず D と判断する根拠はない。
- 報告（未検証）: tests/project-maps/map-read-api.test.ts:178 A — stale version、別Project repository/version、別version evidenceをそれぞれ不変条件違反として拒否。4種類の異なる不正入力を1ケースで検証。
- 報告（未検証）: tests/project-maps/map-read-api.test.ts:217 A — DRAFT evidenceを投影拒否し未確定情報の露出を防ぐ。
- 報告（未検証）: tests/project-maps/map-read-api.test.ts:234 A — serializerが別Projectと絶対pathを拒否し安全な境界を保つ。
- 報告（未検証）: tests/project-maps/map-read-api.test.ts:254 A — self relationのCALLS/IMPORTS許容、privatePayload除外、凍結、8種の不正patch拒否、非self OTHER_KIND・null evidence許容を1ケースで検証。関数内ループは別テスト登録ではない。
- 報告（未検証）: tests/project-maps/map-read-api.test.ts:281 A — cookie経由GETの完全なCURRENT DTO、認証失敗403、read例外503、EMPTYを検証。authorizeはstubであり実際の権限付与の検証ではない。
- 報告（未検証）: tests/project-maps/map-read-api.test.ts:371 A — 繰上げversionから旧Evidenceを参照し、repositoryId、sourceDigest、baseCommitSha、restoreGeneration、statusの5不一致を拒否する。
- 報告（未検証）: tests/project-maps/map-read-api.test.ts:397 A — ALLOWED応答のprojectId、userId、projectContext、operationKey、負数／小数／安全整数超過／文字列permissionVersionの計8不正を503としmap I/O前に停止する。
- 報告（未検証）: tests/project-maps/map-read-api.test.ts:449 A — PROJECT_INITIAL_ANALYSISの旧証拠と永続copyを正規参照1件にまとめ、edge、分析metadata、凍結、serialize成功、入力非変更を検証。凍結などの内部的なassertionだけを根拠に全ケースをCとはしない。
- 報告（未検証）: tests/project-maps/map-read-api.test.ts:468 A — 2 hop copyの逆順入力でもedgeとevidenceRefsを元証拠に正規化。
- 報告（未検証）: tests/project-maps/map-read-api.test.ts:479 A — provenanceのsourceEvidenceId、sourceMapVersionId、sourceContentDigest各2種の欠落・不一致、元proof未選択、provenance省略、およびproject/generation/ownership/task/execution/contract/artifact/source kind/evidence kind/userの10不一致を拒否。全て1登録。
- 報告（未検証）: tests/project-maps/map-read-api.test.ts:515 A — repositoryId、mapKindの2種類について、それぞれ有効な別Snapshot groupをまたぐcopy lineageを拒否。
- 報告（未検証）: tests/project-maps/map-read-api.test.ts:533 A — 元proofが自身またはcopyをsourceとする2設定で自己参照と循環を拒否。
- 報告（未検証）: tests/project-maps/map-read-api.test.ts:548 A — 通常copyの正規化後も別proof、approved application、application copyを正しい独立証拠として保持。
- 報告（未検証）: tests/project-maps/repository-setup-projection.test.ts:34 A — AのbaselineがBの開始を妨げず、Bのbinding/DraftがA表示を汚染しないことをbaseline、canStart、draft、updateStatus、進捗で確認。
- 報告（未検証）: tests/project-maps/repository-setup-projection.test.ts:51 A — DraftのrepositoryId、commit、root version、binding ID、base map versionの5不一致は非表示、旧root bindingなら開始可能であることを検証。
- 報告（未検証）: tests/project-maps/repository-setup-projection.test.ts:62 A — ACTIVE bindingの期限ちょうど／期限超過、base map／root／commit不一致の5入力について状態・進捗・再開始・updateStatusを検証。加えて期限前ACTIVEのQUEUED DTOと期限切れCLAIMEDの再開不可を検証。
- 報告（未検証）: tests/project-maps/repository-view.test.ts:45 A — mock Prisma reader経由でselected BのEMPTY/shared root/候補、BのDraft、stale Draft非表示、全体viewのA map、foreign repository拒否、restore generation不一致のrejectを検証。DB自体は使用しない。
- 報告（未検証）: tests/project-maps/repository-view.test.ts:71 A — 展開 roleKey=PROJECT_ADMIN: PROJECT_VIEW要求の受理、repository B表示・no-store、foreign/disabled 403、重複repositoryIdと不明viewの400、旧queryの互換200を検証。
- 報告（未検証）: tests/project-maps/repository-view.test.ts:71 A — 展開 roleKey=MEMBER: 同じ入力と出力をMEMBERのALLOWED decisionで検証。authorizeはstubであり実際のロール権限設定を検証しない。
- 報告（未検証）: tests/project-maps/repository-view.test.ts:71 A — 展開 roleKey=VIEWER: 同じ入力と出力をVIEWERのALLOWED decisionで検証。authorizeはstubであり実際のロール権限設定を検証しない。
- 報告（未検証）: 動的登録は repository-view.test.ts:70-71 の [PROJECT_ADMIN, MEMBER, VIEWER] のみ。その他のforループはケース内部の逐次assertionで、別登録にはならない。repository-view のroleケースは入力が異なり、tests/project-maps/viewer-progress.test.ts:108-130 にも MEMBER/VIEWER の PROJECT_VIEW テストがあるが、そちらは詳細progressと秘匿フィールド除去を扱い、同じrepository選択・不正query・旧queryの検出境界ではないため B の代替にはしない。
- 報告（未検証）: Eに該当する実DB・外部境界の重複は対象では確認できない。Fに必要な互換・動的参照の完全な証明もない。静的監査ではCIで価値あるケースが実際に到達したことは証明できず、DとA等は一般に両立し得る。
- 報告（未検証）: 基準コミットは依頼で指定された 926772ffe2e8b13644de942190671860012db6c7。提示された開始時git情報の短縮HEADは926772fと一致するが、現在のHEADや後続変更は読み取り専用ツールで独立確認していない。

## Follow-up

- なし
