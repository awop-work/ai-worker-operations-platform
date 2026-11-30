# draft-rollback-candidate-review-20261103 実行Summary

- Task: draft-rollback-candidate-review-20261103
- Worker: slot-1
- Attempt: a3481c0a-45bf-482f-a61f-a6d58ab3d0b5
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-03T04:19:08.272Z

## 実行結果

修正候補には、transaction-bound呼び出しで入力検証が例外を投げた場合に、先行する外側の書き込みをコミットできてしまう欠陥がある。OPEN Clarifyingの明示的な拒否とDraft INSERT失敗時の処理は、提示されたコードとfake transaction上のテストでは意図に沿っているが、実PostgreSQLと競合の検証は残る。

## 変更Path

- なし

## 検証

- shasum -a 256 candidate patch: 指定されたSHA-256と一致。パッチ、隔離スナップショット、現行ソース、対象Ticketと要件を読み取りで照合した。
- テスト・DB・ネットワーク操作: 契約上の制約に従い未実行。コーディネーターによる独立テストの結果も実DB成功の根拠にはしていない。

## Findings

- 報告（未検証）: [P1] transaction-boundの入力検証例外は外側のトランザクションをロールバックしない。候補の [local path omitted] は prepareResultIngress の例外を捕捉して直ちに PRE_WRITE_REJECTED/INVALID を返すため、1145行の transaction-bound 判定に到達しない。例えば不正なproposalや不正な入力で外側の処理が先に書き込みを行っていると、呼び出し元が結果を返すだけでトランザクションがコミットし得る。catch側もtransaction-boundでは例外を伝播させ、先行書き込みと不正入力を組み合わせた回帰テストを追加する。
- 報告（未検証）: 確認した事実: Request transitionのREJECTEDはRequest更新前に返り、Draft INSERTもその後なので、通常の独立トランザクションではOPEN拒否がDraftまたはRequestを書き込まない。INSERT例外はtransaction callbackの外まで伝播するため、実トランザクションが正常にロールバックすればRequest更新も戻る。commit例外はPRE_WRITE_REJECTEDへ変換されず、SupervisorのpersistenceFailuresに記録される。
- 報告（未検証）: 確認した事実: 同一operationの既存Draft照合はtransition前に残り、Supervisorは保存成功後にのみaccepted indexへ登録する。候補の明示的OPEN拒否テストは同一operationの再送成功を確認する。追加されたtransaction-boundテストはOPEN拒否を直接呼んでおり、入力検証例外やSupervisorが例外を捕捉する呼び出し経路は検証していない。外側のロールバックには例外をtransaction callbackの外へ伝播させる必要がある。
- 報告（未検証）: 確認した事実: transitionの既存throwing APIはREJECTEDを従来の状態遷移エラーへ変換し、候補にカスタム例外クラスは追加されていない。fake transactionはMapのスナップショットを復元するもので、PostgreSQLのロック、分離レベル、制約競合、commit時の不確実性を実証しない。

## Follow-up

- 専用PostgreSQLでOPEN拒否、INSERT失敗後のRequest rollback、transaction-boundの各拒否経路と先行外側書き込みのrollback、commit例外の扱いを確認する。
- 同一Requestへの並行Draft保存、同一operationの重複、Clarifyingの追加・解決とDraft遷移の競合を実DBで検証し、Request versionと未解決質問の不変条件を確認する。
