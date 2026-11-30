# test-audit-runner-batch-075 実行Summary

- Task: test-audit-runner-batch-075
- Worker: slot-3
- Attempt: 63d26d80-0385-40a3-8b71-72d49f12bb11
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-20T01:21:41.747Z

## 実行結果

静的監査: 3ファイル、test宣言5件、登録されるruntime test 5件。主分類はA 5、B 0、C 0、D 0、E 0、F 0、U 0。テスト実行・リポジトリ変更なし。

## 変更Path

- なし

## 検証

- 静的読取: 対象3 test、package.json、tsconfig.test.json、.github/workflows/ci.yml、関連実装・fixture・要件: 実行経路と5件の宣言・内部反復を確認。テストやCIは実行していない。

## Findings

- 報告（未検証）: 実行経路: package.json:15,21-23 はTypeScriptをコンパイルしunit配下の*.test.jsを収集する。.github/workflows/ci.yml:17-19,72-76 はself-hosted macOS ARM64でunit suiteを実行する。Swiftの2件は非Darwinではskipされるが、CI条件が常に不成立という証拠はない。CI実行状況は静的推定であり実行結果ではない。実行状態と価値分類は重なり得る。
- 報告（未検証）: tests/unit/runner-onboarding-uninstall.test.ts:94 — A: native uninstall confirmation, cancel, busy, failure, retry, success and Finish use actual actions。実AppKit actionを使い、キャンセル既定、処理中の二重起動防止、開始・登録との競合抑止、失敗時の秘密出力非表示と再試行、成功後Finishを検査する（同:18-80,120-127）。Swift内の[true,false]は登録済み／未登録の2反復であり、別Node test登録ではない。requirements/05-local-runner.md:70の失敗後の保持・再試行に関連するが、このfixtureは実際のcredential削除やサーバー解除を検証しない。
- 報告（未検証）: tests/unit/runner-release-entrypoint.test.ts:19 — A: Runner Info.plist exposes a regular onboarding app with its packaged icon。生成plistにicon設定がありLSUIElementがないことを検査し、可視の導入アプリという利用者向け契約を守る（同:20-29、requirements/05-local-runner.md:66）。実bundle上のアイコンファイルそのものはこのテストの対象ではない。
- 報告（未検証）: tests/unit/runner-release-entrypoint.test.ts:32 — A: provisioning profile plist decoding preserves expiry when unrelated values are date and data。date/dataを含むXMLから期限とentitlementを抽出し、Keychain identityまで検査する（同:33-69）。署名用identityの変換境界を検出する。tests/unit/awop-05-10-c0-distribution-signing.test.ts:44-69,434-450は構築済みオブジェクトの期限検査で、同じXML decoding境界の代替とは確認できない。
- 報告（未検証）: tests/unit/runner-release-entrypoint.test.ts:72 — A: distribution verification rejects a legacy top-level main.js without the current entrypoint。旧dist/main.jsだけ存在する配布物を作り、現在のdist/src/runtime/main.js欠落を拒否することを検査する（同:75-99、packaging/release.ts:1070-1092）。正規entrypointが存在する条件と比較するpositive controlはこのテストにない。
- 報告（未検証）: tests/unit/runner-repository-setup-ui.test.ts:85 — A: native setup requires explicit confirmation, keeps retry input, and guards busy/empty state and keyboard focus。実AppKit actionと合成childで明示承認、cancel、処理中の二重送信・終了抑止、失敗後の入力保持と再試行、保存、空catalog、keyboard/accessibility、失敗messageの秘匿を検査する（同:24-79,95-105）。childはCATALOG、失敗AUTHORIZE、成功AUTHORIZE、空CATALOGの順を返す（tests/unit/fixtures/runner-repository-setup-child.ts:18-31）。requirements/05-local-runner.md:56,147の同意と設定に関連するが実サーバー認可や永続化は検証しない。
- 報告（未検証）: 動的登録: 対象3ファイルには各1・3・1の計5個のtest宣言があり、データ駆動のtest登録はない。uninstall Swift fixtureのregistered=true,falseのみ内部反復で、5件に加算しない。ほかの複数assertionは各testの一部。
- 報告（未検証）: B/Eに必要な同じ入力境界・観測結果・障害を検出する具体的な代替は確認できなかった。Aは監査範囲で確認した独立した重要境界に基づく暫定判断であり、リポジトリ全体での重複不存在の証明ではない。実境界を使う2件についてもunitによる十分な代替が示せないためEとはしない。
- 報告（未検証）: 基準commitは指定されたceec19caf5a86c11c8bd5c9709473338aa5586ae。開始時の提供git statusはceec19cを示すが、現在のHEAD・差分は別途検証できていない。後続変更を示す証拠は確認していない。

## Follow-up

- なし
