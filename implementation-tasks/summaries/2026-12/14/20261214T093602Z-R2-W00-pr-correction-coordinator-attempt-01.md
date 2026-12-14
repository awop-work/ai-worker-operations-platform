# R2-W00 PRレビュー指摘の修正

- Worker: `Coordinator`
- Attempt: 手動記録 01
- Outcome: `partial`
- Execution Repository: `spec`
- Updated At: 2026-12-14T09:36:02Z

## 実行結果

4つのPRの指摘5件を要件と実装に照らし、すべて修正した。仕様PR #287 の `06be8f365` と[前回の集計](./20261214T083311Z-R2-W00-coordinator-attempt-02.md)では、通常のMacでの導入と更新を確認する前に完了に数えていた。AWOP-17-07-C1を進行中に戻し、R2-W00は12件中11件、第2フェーズは137件中11件完了に訂正した。

## 変更Path

- `implementation-tasks/EXECUTION_ORDER.md` と `implementation-tasks/17-phase-2/tickets/` の AWOP-17-06-C1・C2、07-C1〜C3、15-C1。再検証の記録は同日の各Summaryを参照。
- awop-project-access #1 `772205892` の `src/bindings/registration.rs` と awop-protocol #28 `963fef35c` の `crates/awop-protocol/src/wire/dto/`、`crates/awop-protocol/src/rules/runner/analysis.rs`、TypeScriptの契約と両言語の適合例。
- awop-runner #80 `d6bbb9429` の `crates/awop-runner/src/installation/`、`README.md`、`docs/dev/runner-distribution.md`。

## 検証

- [権限判定](./20261214T084832Z-R2-W00-PR1-runner-name-slot-1-attempt-01.md)のRust試験13件、[共通契約](./20261214T085322Z-R2-W00-PR28-contracts-slot-1-attempt-01.md)の `contracts verify --scope all`、型検査、`npm test` 257件に合格。
- Control Planeの一時コピーで修正後の依存先を揃えた。TypeScriptの公開契約と `cargo test --locked --offline -p awop-control-plane --test correction_contracts` で、Runner名266通りと初期解析のコミット組み合わせ12通りの結果を照合した。実サーバー、DBの変更はない。
- [Mac版の初回試験](./20261214T085814Z-R2-W00-PR80-finder-slot-2-attempt-01.md)で導入・更新のRust試験46件、合成手順15例、Swiftとシェルの構文確認に合格。Workerの `osacompile` 実行申請は自動承認審査で却下された。Coordinatorが承認手続きを経てコンパイルし、[再検証](./20261214T093035Z-R2-W00-PR80-finder-slot-1-attempt-02.md)で入力の一致を確認した。実機の操作は未実施。
- 進捗、依存、文書リンク、`git diff --check` に問題なし。awop-opsの `check-traceability`、`check-decision-mapping`、`check-open-decisions` は既存のテスト台帳件数、A-25、B-09等で失敗し、修正前と出力が一致した。

## Findings

- 名前の先頭・末尾などの制御文字を見逃す契約と権限判定を修正した。初期解析では割り当てたコミットと結果の対象が違えば、証拠の有無にかかわらず拒否する。
- Finder起動で利用できない制御端末に依存していた。アプリ内の確認をmacOSのダイアログに変更した。起動前の外部検証には端末を使う。署名・公証済みDMGでの実測までは配布不可。
- [起動経路の再レビュー](./20261214T093220Z-R2-W00-PR80-path-check-slot-2-attempt-01.md)で、既存の更新処理が確認中に受領した作業を停止し得ると判明した。起動用ロックや停止対象のプロセス照合では防げない。

## Follow-up

- 承認済みの修正版DMG、独立した配布情報、隔離Mac、操作範囲を確認後、導入・登録・手動更新と失敗時の旧版保全を実測する。AWOP-17-07-C2で入力中の作業受領と安全な更新中止を検証する。
- 名前付き登録のWeb、サーバー、DB、Runnerを通す確認は各実装の契約版を合わせて行う。
