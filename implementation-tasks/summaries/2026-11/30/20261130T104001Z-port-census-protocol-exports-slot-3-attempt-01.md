# port-census-protocol-exports 実行Summary

- Task: port-census-protocol-exports
- Worker: slot-3
- Attempt: c1677639-2c69-46fd-b84b-1d1129158ccb
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-30T10:40:01.064Z

## 実行結果

静的な比較で、Conversation の replay 判定差と Task Contract の公開検証入口の欠落を確認した。全公開 runtime behavior の網羅的な対応付けと同値性判定は未完了である。リポジトリは変更していない。

## 変更Path

- なし

## 検証

- git show / git grep / git diff による指定範囲の静的比較: 11c5bc6、529b060、37b6880 のローカル Git オブジェクトを確認。実行テスト、サービスへの接続、probe は行っていない。

## Findings

- 報告（未検証）: 【確認済み・Conversation replay】11c5bc6:runner-api/runner-conversation-contract.ts:1713 は parse 後の payload を JSON.stringify で比較する。JavaScript では baseRevision の 1、1.0、1e0 は同じ数値として直列化される。一方 529b060:crates/awop-protocol/src/rules/runner/conversation_delivery.rs:170 は serde_json::Value の payload を直接比較するため、整数と浮動小数表現が異なると同一 command を conflict と判定し得る。37b6880 は同ファイルに PLAN_REVISION_REQUEST の baseRevision 正規化と回帰例を追加している。これは 529b060 の結果とは別の後続変更である。
- 報告（未検証）: 【確認済み・Task Contract 公開入口】11c5bc6:runner-api/task-contract-schema.ts:494,656 は scope と forbiddenScope の重複判定、公開 validator、throwing parser、type guard を提供する。529b060:schemas/runner/task-contract.schema.json:1 は構造 Schema であり、追加規則が必要と明記する。529b060:crates/awop-protocol/src/rules/runner/request_intake.rs:111-191 には intake 内部で使う重複判定が存在するが、該当する独立した公開 Task Contract validator または scope-conflict 関数は rules 配下に確認できなかった。Schema validator を使うだけでは旧公開入口の意味検証とエラーを代替できない。
- 報告（未検証）: 【確認済み・Schema と意味規則】529b060:crates/awop-protocol/src/validation/mod.rs:8 は Schema の成否のみを返す。対して 529b060:crates/awop-protocol/src/rules/runner/code_graph.rs:42 と workflow.rs:61 は参照整合、重複、payload 制限などの手書き検証を持つ。11c5bc6:runner-api/code-graph-contract.ts および task-workflow-contract.ts の対応を評価するときは Schema の存在だけで parity を判断できない。個々の境界値とエラー順序の完全一致は未確認。
- 報告（未検証）: 【確認済み・比較器の範囲】529b060:conformance/v1/compare-common.mts は固定版を読み、common と worktree の指定 fixture を比較する。529b060:tools/contracts/verify-typescript.mts:79 は固定版と現行 TypeScript の shared rows を比較し、生成 Schema validator も検査する。これは Rust の全公開意味動作を旧版と直接比較した証拠ではない。conformance/v1/manifest.json は Runner、Browser、Web 由来の fixture と P6 adoption 未完了を別途列挙している。
- 報告（未検証）: 【確認済み・範囲分類】11c5bc6:package.json は root、common、browser-api、runner-api と legacy subpath を公開する。529b060:spec/contract-inventory.md は 35 契約モジュールと各入口を対応付ける。conformance/v1/manifest.json の Web 由来 parseTaskComments と parseImpactAnalysisResponse は Web consumer の fixture であり、旧 Protocol の公開 export と同一視できない。純粋な型は runtime behavior の移植対象とは区別する必要があるが、全シンボルの分類は完了していない。
- 報告（未検証）: 【確認済み・37b6880 と作業ツリー】指定範囲で 529b060 と 37b6880 の間の変更は crates/awop-protocol/src/rules/runner/conversation_delivery.rs のみ。現在の作業ツリーには複数の未コミット変更があり、基準版の評価には含めていない。
- 報告（未検証）: 【未解決】P2 の ID、Envelope、digest、delivery、worktree、P3 の pairing、transport、cancel、checkpoint、task、decision、workflow、analysis、impact、conversation、finalizer、P4 の removal と repository scope の全 export について、許容・拒否・正規化・エラー・直列化の個別比較は未完了。P5 fixture の具体的網羅率、P6 consumer で到達する効果、37b6880 の修正以外の残余差分も確定できない。

## Follow-up

- Coordinator の全 export・具体 fixture inventory と突き合わせ、未比較の各 family について 11c5bc6 と 529b060 の対応する実装、Schema、意味規則、呼出経路を個別に確認する。
- Task Contract の独立公開入口の必要性と、Schema のみを使用する consumer が存在するかを、承認済みの範囲で確認する。
