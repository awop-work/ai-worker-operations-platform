# review-g2-runner-replay-boundary-20382f8 実行Summary

- Task: review-g2-runner-replay-boundary-20382f8
- Worker: slot-1
- Attempt: ffa55b08-a540-4afa-afc6-47caafa28cf8
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-08T17:00:55.296Z

## 実行結果

読み取り専用レビューで、保存済み失敗結果の照合省略と、旧Integration Testの代替に必要な実行経路の検証不足を確認した。候補patchのSHA-256は指定値と一致したが、候補ディレクトリはGitリポジトリではなく、指定treeの一致は確認できなかった。

## 変更Path

- なし

## 検証

- shasum -a 256 g2-runner-5375901-notification-replay.patch: 指定されたa99660254855f65a6f3e04942b5611c71b1dbfde0a6d31e052572bc780a5e232と一致。
- git -C [local path omitted] rev-parse HEAD^{tree}: 候補ディレクトリがGitリポジトリではないため確認できなかった。旧試験は指定どおり実行していない。

## Findings

- 報告（未検証）: [P1] 保存済み失敗結果は実状態を照合せず再送される。候補のcrates/awop-runner/src/runtime/installed_finalizer.rs:288はSUCCEEDED以外を直接notifyへ送り、同ファイル:602-627の定期再送も失敗結果を直接retryする。stored_outcomeはREMOTE_STATE_UNKNOWN以外のSAFE_STOPPEDをFAILEDとして受け入れるため、通知喪失後にRepository等の実状態を確認せず失敗を通知できる。requirements/09-interface-and-artifacts.md:121とAWOP-09-02-C2の「実状態確認前に成功／失敗を確定しない」に照らして、失敗結果の扱いを是正する必要がある。
- 報告（未検証）: [P1] 旧試験の代替として、新しい成功再送経路の統合検証が不足している。tests/integration/awop-09-02-git-notification-reconcile.test.tsは再接続後の送信Session、元Operation・Payload Digest・Executionの保持、送信回数、NOTIFIED更新を実Transport境界で確認していた。候補の追加試験はfinalizer.rs:793以降の照合関数、ownership.rs:574以降のowner取得、installed_finalizer.rs:807以降のjournal条件を個別に確認するが、retry_saved、再取得経路、manual CLIから照合成功後に実際に送信され、Git effectが再実行されないことを結び付けていない。各入口について、元の結果と識別子、送信回数、effect未実行、ACK後の永続状態を確認する必要がある。
- 報告（未検証）: [P2] 成功再送の拒否とACK境界も新経路では未検証。installed_finalizer.rs:263-269はACCEPTED／DUPLICATE後に条件付きでNOTIFIEDへ更新し、:301-330は所有権・現在record・観測一致を要求する。一方、同ファイル:863以降のACK試験は旧retry関数を直接呼び、新しいnotify_saved／notifyを通らない。照合不一致または所有権・session失効時に送信しないこと、拒否・送信失敗・ACK前のrecord変更時にNOT_NOTIFIEDを維持すること、ACCEPTED／DUPLICATEでのみ現在のrecordを更新することを、該当経路で検証する必要がある。

## Follow-up

- 候補tree 20382f8782e75d33568d5658a7c26c859faa0d4aを検証できる読み取り専用のGit参照、または候補ファイルと基準commitからtreeを検証した証拠を提示してください。
