# test-audit-control-plane-batch-098 実行Summary

- Task: test-audit-control-plane-batch-098
- Worker: slot-3
- Attempt: 160fede7-e8a0-4dc2-a91f-de64af7f633f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:39:42.714Z

## 実行結果

独立した静的調査の結果、2ファイルのテスト宣言は計7件、登録される実行時ケースも7件。主分類はA: 7、B/C/D/E/F/U: 各0。実行状況とテストの価値は別軸であり、以下のAは実行成功を意味しない。テスト実行・ファイル変更・外部接続は行っていない。

## 変更Path

- なし

## 検証

- 静的読取: package.json、.github/workflows/ci.yml、tsconfig.control-plane-tests.json、対象テスト、関連実装・仕様: 完了。テスト実行・CI結果確認は依頼の制約により未実施。

## Findings

- 報告（未検証）: 実行入口: tsconfig.control-plane-tests.json:69 が両ファイルを含み、package.json:51-53 のcheckはビルド後 test:run:regular を呼ぶ。.github/workflows/ci.yml:18-39 はPRと手動実行のcheckでこれを呼ぶ。scripts/quality/run-compiled-tests.ts:44-60,80-86,98-125 はコンパイル済み.test.jsを収集して起動し、scripts/quality/database-gate-test-paths.ts:126-151 の除外対象はtests/integrationに限定される。両対象にはskipや環境条件による登録分岐はない。これらは静的な実行経路であり、実CIでの実行・成功は未確認。
- 報告（未検証）: tests/unit/awop-05-10-r6-c2-download-response-serialization.test.ts:47 — A — 正規の相対DMG URLがpersonalおよびproject settings両serializerで保持され、unavailableが両方で保持される。応答境界での正規URL誤拒否とunavailable回帰を検出する。specのimplementation-tasks/05-local-runner/tickets/AWOP-05-10-R6-C2-download-response-serialization.md:24-30に対応し、配布形式の現行DMG仕様はrequirements/13-decisions.md:180。:78はavailableの詳細を重複して検査するがunavailableを検査せず、全ケースを代替しない。
- 報告（未検証）: tests/unit/awop-05-10-r6-c2-download-response-serialization.test.ts:60 — A — 8値を単一テスト内で両serializerに通し、いずれも例外になることを検査する。値は拡張子zip、version不一致、query付き、外部https、protocol-relative、traversal、backslash、改行。各入力は独立登録ではなく最大16回のassertionで、先行失敗時は後続が実行されない。例外の型や理由は検査しない。tests/unit/awop-05-10-r6-c0-runner-release-metadata.test.ts:43-69は一部の入力をmetadata parserで検査するが、serializer境界の例外を代替しない。
- 報告（未検証）: tests/unit/awop-05-10-r6-c2-download-response-serialization.test.ts:78 — A — 配布metadataをparseRunnerReleaseDistributionに通した後、両serializerのrunnerDistributionが全フィールドで変化しないことを検査する。:47のURLとstatusの検査よりchecksum・署名等の完全な応答保持を検出する。tests/unit/awop-05-10-r6-c0-runner-release-metadata.test.ts:97-117はrepository readでの保持でありserializer境界は通らない。
- 報告（未検証）: tests/unit/awop-05-10-r7-pairing-codes.test.ts:88 — A — 認証済み本人のownerUserIdで初回発行し、201、no-store、code・期限・serverUrlの応答を検査する。receiver identity assertionも含み、実repository methodのthis喪失による発行失敗を検出する目的がspecのimplementation-tasks/05-local-runner/tickets/AWOP-05-10-R7-C8-pairing-method-receiver.md:11-23に明記される。これはmock境界の検証であり、実DBや実証明書の検証ではない。
- 報告（未検証）: tests/unit/awop-05-10-r7-pairing-codes.test.ts:101 — A — 未認証401とno-store、CSRF欠落403、owner指定など非空bodyの400および発行呼び出しが増えないことを確認する。本人以外のowner指定禁止などはspecのimplementation-tasks/05-local-runner/tickets/AWOP-05-10-R7-C1-owner-pairing-code-api.md:12-14に対応。received.length === 1は:88の先行呼び出しに依存するため単独実行時の独立性に注意。
- 報告（未検証）: tests/unit/awop-05-10-r7-pairing-codes.test.ts:122 — A — Runner再認証の成功200、rejected 401、偽装されたエラーcodeと予期しない例外の503への変換を検査し、内部詳細を公開しない応答を確認する。登録済みRunnerの再認証という公開境界の失敗処理で、mockのため実credential検証やDBの保証は対象外。
- 報告（未検証）: tests/unit/awop-05-10-r7-pairing-codes.test.ts:146 — A — 再認証code発行でCSRF欠落403、session欠落401、成功201、異なるrunnerIdの応答・null・保存例外に対する503、owner拒否401を検査する。実際のowner認可・永続化ではなくrouteに渡された依存の結果とHTTP境界を検査する。
- 報告（未検証）: 宣言・実行時件数: serialization側3宣言/3ケース、pairing側4宣言/4ケース。動的にテスト登録するループやデータ駆動登録はない。serialization:72の8 URLのループは単一ケース内部の反復であり、8ケース追加しない。各ケースに複数assertionまたは複数応答があるため、分類はケース単位であり各assertionの重複可能性を否定しない。
- 報告（未検証）: 基準commitは利用者提供の開始時git statusにある926772fと整合するが、この環境でHEAD全体や作業ツリーの現時点を検証する手段は使用しておらず、後続変更の不存在は断定しない。観察範囲では後続変更を示す証拠はなかった。

## Follow-up

- なし
