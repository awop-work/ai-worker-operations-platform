# runner-fixture-errors-review-20261109 実行Summary

- Task: runner-fixture-errors-review-20261109
- Worker: slot-1
- Attempt: 1abdf4b3-46c4-427c-b37f-47aa3280b104
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-09T02:52:12.378Z

## 実行結果

候補差分を読み取り専用でレビューし、run() の失敗分類に1件の挙動変更を確認した。ファイルの変更やテストの実行はしていない。

## 変更Path

- なし

## 検証

- shasum -a 256 candidate.patch: 指定された SHA-256 d9dcbbc12f32b0594abc95fe0b2ee682ebee69eb2b714f53cbf92358fc7e6561 と一致。
- 候補差分、3組の before/after、指定された要件、Runner 内の呼び出し元とテストの静的確認: 実施。Coordinator が報告した TypeScript と非 Git テストの成功は独立に再実行していない。実 Git、macOS ネイティブ、ネットワーク、ブラウザー、データベースの検証も実行していない。

## Findings

- 報告（未検証）: [P2] after/tests/fixtures/awop-12-02-runner/index.ts:976 — run() は probe() が返す正当な CLEANED 分類を Git failure に変換する。例えば公開された fixture.initialize を元の initialize の呼び出し後に adapter.dispose() する wrapper に差し替えて run() を呼ぶと、probe() は 872–873 行で attempt cleaned と判定するが、run() は 983 行で Git operation failed を返す。before の run() は同じ fixture error をそのまま返していた。秘密を含む例外や偽装例外を転送せず、信頼できる内部状態に基づいて分類を維持する必要がある。追加テストは直接の probe() だけを確認し、この run() 経路を検証していない。
- 報告（未検証）: 観測事項: activation は明示的な testOnly を要求し、未指定 mode は FAKE、REAL と REAL_MACOS は MACOS に正規化する。両 adapter は同じ dispose 状態を使い、MACOS は非 Darwin で unavailable となる。既存の MACOS adapter 自体も host 選択を示す fixture であり、本番 Runner やネイティブ処理の実行ではない（after/tests/fixtures/awop-12-02-runner/index.ts:333, 693）。
- 報告（未検証）: 観測事項: cleanup は adapter の dispose、worktree の除去、root の削除、残存確認の順で実行し、失敗時は参照と状態を保持するため明示的な再試行が可能。run() は失敗後に cleanup を再試行する。initialize 失敗時に root 削除も失敗すると、その失敗は抑止され、初期化前に公開 handle が保存されていなければ後から fixture 経由で再試行できない。これは before にも存在する制限で、今回の新規回帰とは確認していない（after の同ファイル 803–843、915–983 行）。
- 報告（未検証）: 観測事項: 削除された error factory と type guard の Runner 内の呼び出しは変更対象の2つの integration test に限られ、削除された adapter selector と macOS factory の外部呼び出しは指定 read scope 内に見当たらなかった。新しい catch は adapter の秘密を含む例外を固定メッセージに置き換える。ただし変更可能な observe が正常値として任意のデータを返す場合は runner evidence にそのまま入り得るため、すべての入力・例外・出力について漏えいがないとは断定できない。この制限も before から存在する。
- 報告（未検証）: テスト評価: 追加テストは activation の Proxy 例外、失敗した dispose 後の handle 保持、例外を投げる observe、および dispose 後の直接 probe を確認する。run() の分類と cleanup 再試行、偽装された fixture error、初期化途中の cleanup 失敗はカバーしていない。package.json では通常の npm test は unit 等を対象とし、変更された integration test は別の test:integration で実行される。

## Follow-up

- run() で正当な cleaned 分類を維持し、秘密を含む例外や偽装例外を固定メッセージに変換する経路を対象テストで確認する。
- 最終 combined pass で実 Git と macOS ネイティブの検証を実施する。
