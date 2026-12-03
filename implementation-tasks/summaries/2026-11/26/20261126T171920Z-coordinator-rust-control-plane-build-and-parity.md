# Control Plane Rust 配布物の再ビルドと旧版照合

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `spec`、`control-plane`
- Updated At: 2026-11-26T17:44:43Z

## C10 の配布ビルド

固定 Rust バージョンに合わせた Linux amd64 のイメージを `.github/workflows/deploy-staging.yml` で選ぶ。イメージ内のコンパイラが指定バージョンと一致することを確認し、依存取得とオフラインビルドの両方で明示的に選択する。従来のコマンドは Rustup がオフライン環境で Toolchain を同期しようとして失敗した。

同じ固定依存を使い、別のビルド先で Control Plane の生成物を削除して再コンパイルした。3 バイナリと配布アーカイブは元の出力にバイト単位で一致した。アーカイブの SHA-256 は `12595a05aadee5b547755049e8c057f60049ca2b86add281af6e636361f7ce95`。中央の配布検査で同梱の SQL 79 件を照合した。中央の配布テスト 123 件、配置設定検査、Workflow の YAML と Bash の構文検査が通った。

Linux 版の PostgreSQL 試験では、認証済みの同一 Runner が同時にポーリングしても保存済み結果を再開し、次のコマンドを一度だけ発行した。対象の変更と DB 検証は [C4・C9 の記録](../../tickets/04-workflow/AWOP-04-13-C1/20261126T170245Z-coordinator-rust-command-poll-recovery.md) に残した。

後続の [C3 の Runner 選択修正](../../tickets/09-interface-and-artifacts/AWOP-09-21-C14/20261126T173937Z-coordinator-rust-conversation-runner-selection.md) も含め、Linux amd64 の 3 バイナリを別のビルド先で生成して一致を確認した。この時点のアーカイブ 2 出力も同一で、SHA-256 は `b98b15c54b825ccec455ef0e8af307b6e79b00e838512a5f720cdcfb527f5ca7`。中央の配布検査で SQL 79 件を再照合した。

一時停止中の `SAFE_STOPPED` 受付まで含めた最終候補も Linux amd64 でビルドし、同じバイナリから生成したアーカイブ 2 出力が一致した。この候補の SHA-256 は `0a88e2f41688b1d8192357f73964a91583215d4d6cc5cab596b16b85d8a7a393`。中央の配布検査で SQL 79 件を照合した。

## 旧版照合

固定旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` と Rust の実際の入口、DB 制約、正式要件を照合した。調査範囲を満たさなかった以下の 3 報告は差し戻した。各指摘に対する Jev の修正要否は `UNRESOLVED` だった。

| 対象 | Coordinator が調べた根拠と検証の限界 | Jev の次の確認先 |
| --- | --- | --- |
| [C3 会話の 1–3](20261126T164204Z-cp-local-conversation-parity-remaining-slot-1-attempt-01.md) | 旧版の結果保存に必要な通常 Binding の状態を照合。隔離 DB の制約では `ALLOWED` はリポジトリ側の Binding に属し、通常の Runner Binding には作成できない。権限が有効な本人の承認は HTTP 試験に通った。旧版の全会話分岐の到達条件には未照合の組み合わせがある。 | 提案なし |
| [C6 Finalizer の 1–3](20261126T164201Z-cp-local-finalizer-parity-remaining-slot-2-attempt-01.md) | 候補の選択順に差がある。現行 Runner・Session に絞って候補を取得する Rust の処理が要件を損なう入力は確認できなかった。旧版と Rust は成功と重複受付から継続を呼ぶ。Browser と Runner の両 POST が登録されることを確認した。全 Finalizer 状態での旧版と同じ応答は未照合。 | 2 は `IMPLEMENTATION`。1、3 は提案なし |
| [C8 保持の 1–6](20261126T164207Z-cp-local-retention-contract-remaining-slot-3-attempt-01.md) | 旧版の本番ソース全体を検索し、通常保持の Repository メソッドを呼ぶ定期処理を確認できなかった。新旧とも参照と時刻を呼び出し元から受け取る。Linux の隔離 PostgreSQL と専用 Volume で予定解除、保持、再試行、監査の 2 試験が成功した。全参照が解消した時刻を既存 DB から確定する根拠は得られなかった。 | 1、3、4、6 は `IMPLEMENTATION`、5 は `REQUIREMENTS`。2 は提案なし |

[AWOP-09-08-R2](../../../09-interface-and-artifacts/tickets/AWOP-09-08-R2-pr89-durable-lifecycle-delete-reconcile.md) の故障条件を隔離 DB で再現した。本体削除後に監査 INSERT を失敗させると、保留状態と試行バージョンが DB に残った。同じ試行を再送すると、本体不在を照合して削除済み状態と成功監査 1 件に収束した。指摘 3 の Jev 再評価は `UNRESOLVED` のままで、`IMPLEMENTATION` の提案は閾値未満だった。Coordinator は保持処理の復旧動作を試験で確認し、通常保持の本番接続は上表の参照履歴の不足が残ると判断した。

## 受入に残る範囲

- 配布候補の操作一覧は 97 件中、実装済み 84 件と部分対応 13 件。旧版との挙動が確認できた分岐だけを検証結果に含めた。
- 通常添付の自動保持は、Task 終端と全有効参照の解消を照合できる情報を必要とする。過去の解除時刻は推定していない。
- 実 Runner・Web を組み合わせた G1 と、GitHub Actions および VPS での昇格・切戻しは、ローカル検証の対象外。実配布先に接続していない。
