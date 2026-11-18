# runner-preview-unsent-error-design-20261104 実行Summary

- Task: runner-preview-unsent-error-design-20261104
- Worker: slot-3
- Attempt: b3763a3d-e4a8-49f2-b0dc-6bbc3b0ec89f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-04T10:27:47.978Z

## 実行結果

Preview の未送信エラー分類と Retry までの経路を静的に追跡した。明示的な送信結果への移行案は示せるが、任意の外部 sender と区別する接続方法、および指定範囲外の直接利用箇所は未確認のため、安全な移行が確立したとは判断しない。

## 変更Path

- なし

## 検証

- 指定範囲のソース、要件、テスト、および git diff の読み取り: 静的調査のみ実施。テスト、実装、外部接続は実行していない。

## Findings

- 報告（未検証）: 観測: requirements/09-interface-and-artifacts.md:218-228 は共有前の内容表示とユーザー確認、送信直前の本文・Metadata・添付の Secret 検査、検出または検査失敗時の隔離を要求する。
- 報告（未検証）: 観測: src/artifacts/artifact-preview-share.ts:134-138, 943-1004 では、確認後の制御された send callback が送信先メソッド不在を検出すると、生成した configurationFailure と callback の組を WeakMap に記録して例外を投げる。readTransport はメソッド不在を configuration、getter や呼び出しの失敗を transport と分類する。後者は送信済みの可能性を否定できない。
- 報告（未検証）: 観測: src/artifacts/artifact-secret-composition.ts:340-392 はスキャン対象の本文と Metadata を組み立て、発行済み sendable の Artifact ID・Metadata・本文を Preview と照合してから callback を呼ぶ。WeakMap が同じ callback に結び付けた例外だけを not-sent に変換し、それ以外は再送可能な未送信と判定しない。
- 報告（未検証）: 観測: src/artifacts/artifact-secret-send-retry.ts:292-314, 390-434, 465-499 は明示的 not-sent かつ session 有効の場合に限り上限内で再試行する。例外や不正な outcome は unknown とし、unknown は不確定な送信として後続の重複送信をブロックする。完了済み結果は scope と payload の照合後に再利用する（同ファイル:176-208）。
- 報告（未検証）: 観測: src/artifacts/artifact-secret-scanner.ts:221-228, 735-808, 895-950, 970-1015 の WeakMap と認可 context は、Scanner の発行証明、所有者、Queue、scope および実際の本文を結び付ける信頼境界であり、今回のエラー分類レジストリとは別物である。検出・検査失敗は隔離経路に入る。これらの証明を削除する根拠はない。
- 報告（未検証）: 提案: src/artifacts/artifact-preview-share.ts と src/artifacts/artifact-secret-composition.ts を一組で変更し、制御された Preview sender が成功、送信前の設定不備、送信結果不明を明示的な判別結果として返し、Composition がそれを既存の sendArtifactWithOutcome に写像する。設定不備だけを not-sent とし、transport の例外・不正結果は unknown とする。確認、scan receipt、exact-byte 照合、再認可、隔離、および外向けの固定エラー文言を維持する。
- 報告（未検証）: 未解決の信頼・順序: Composition の公開 scanAndSend は任意の sender を受け取るため、単に構造的な { delivery: "not-sent" } を受け入れると外部 sender が偽装できる。Preview と Composition を内部の共有クロージャまたは明示的な capability で結び、その接続で生成された結果だけを信頼する設計が必要である。任意の外部 sender の例外や申告は unknown とする。callback の完了前に Scanner が復帰する場合や、送信後に Scanner が不正結果を返す場合も既存の待機・不確定状態を保持する必要がある。接続 API の具体形は、既存利用者を調査してから確定すべきである。
- 報告（未検証）: 影響が確認できた本番パスは src/artifacts/artifact-preview-share.ts と src/artifacts/artifact-secret-composition.ts。既存の outcome と証明の振る舞いを維持する参照先は src/artifacts/artifact-secret-send-retry.ts、src/artifacts/artifact-secret-send-retry-support.ts、src/artifacts/artifact-secret-scanner.ts、src/execution/execution-slots-queue.ts。これらの変更が必要とは確認していない。
- 報告（未検証）: 直接更新候補のテストは tests/unit/awop-09-09-secret-scanner-composition.test.ts。現状は実 Composition の未設定からの復旧、送信結果不明の再送抑止、偽造例外、検出・Queue 失敗、正確な送信データを扱う。同ファイルの構造的な fake scanner も callback 契約変更に合わせる必要がある。tests/unit/awop-09-09-secret-scanner-retry.test.ts、tests/unit/awop-09-09-secret-scan-quarantine.test.ts、tests/unit/awop-05-11-c2-task-transport.test.ts は回帰確認対象だが、変更が必要とは確認していない。
- 報告（未検証）: 必要な追加 fake ケース: 送信前に sender が消失し復旧後に一度だけ成功する場合、transport が受理後に例外を投げる場合、外部 sender が not-sent を偽装する場合、Scanner が結果を偽装・すり替える場合、callback 未完了で Scanner が復帰する場合、送信後に Scanner または Queue が失敗する場合、本文・Metadata・scope・発行 Scanner の不一致、確認拒否、検出・検査失敗、秘密値を含む例外の秘匿。各ケースで送信回数と後続 retry の可否を検証する。
- 報告（未検証）: 制限: 指定された4テスト以外の直接 Preview テストや利用者は read scope 外のため調査しておらず、全影響パスの確定はできない。外部サービス、実 HTTP、Keychain、テスト実行も禁止されているため、実環境での配送確定や回帰成功は検証していない。

## Follow-up

- 実装前に Preview API の全利用者と直接テストを含む読み取り範囲を指定し、内部 capability の接続方法と既存の外部 adapter 契約を確認する。
