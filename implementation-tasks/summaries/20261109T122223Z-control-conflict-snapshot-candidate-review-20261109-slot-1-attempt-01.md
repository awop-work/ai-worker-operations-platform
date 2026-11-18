# control-conflict-snapshot-candidate-review-20261109 実行Summary

- Task: control-conflict-snapshot-candidate-review-20261109
- Worker: slot-1
- Attempt: a6c313c0-e417-42fd-9ca8-19c425e043a8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-09T12:22:23.836Z

## 実行結果

読み取り専用のソースレビューでは、製品応答、Project 分離、ロールバックを変える具体的な欠陥は確認できませんでした。実 DB とテストの実行は契約上禁止されているため、動作の実証は未完了です。

## 変更Path

- なし

## 検証

- shasum -a 256（現行 source、candidate source、candidate patch）: 3 件ともタスク契約の SHA-256 と一致。
- 候補差分、関連ソース、指定テスト、C1・C2 Ticket の読み取り: 実施。テスト、DB、ネットワークへのアクセスは行っていない。Coordinator の in-process 60 件成功は報告として扱い、独立に実行・検証していない。

## Findings

- 報告（未検証）: 観察: 候補の両 reader は、従来の検証失敗ごとの code・field・message を含め、すべての失敗を固定メッセージの Error に正規化する。したがって reader 呼び出し元から欠損、削除済み、scope 違反などの内部診断を区別することはできなくなる。これは依頼で指定された変更だが、従来の診断情報が失われる事実は残る。調査した製品側の呼び出し経路では、これらの値への依存は確認できなかった。比較関数の Project scope メッセージは維持される。対象: src/control-server/conflict/conflict-snapshot.ts。
- 報告（未検証）: 観察: Snapshot の読取・検証・hash・freeze の順序、および Project と関連参照の検査は候補差分で変更されない。欠損や不整合は throw され、部分 Snapshot を返す経路は差分上見当たらない。比較時も Snapshot 内部と前後の Project を検査する。根拠: src/control-server/conflict/conflict-snapshot.ts、requirements/07-conflict-and-gates.md、implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-01-C1-conflict-snapshot-read.md、AWOP-07-01-C2-conflict-input-scope-integrity.md。
- 報告（未検証）: 観察: Plan admission は transaction 内の reader 失敗を伝播し、repository の汎用変換は従来の Snapshot code と候補の code なし Error の双方を unavailable にする。assignment は transaction 外で汎用 unavailable に変換する。Claim は reader 失敗を保存処理失敗へ変換し、caller-owned transaction では savepoint を使う。WAITING resume も caller-owned transaction に savepoint を使い、authoritative state の再検査失敗は再開可能としない。実行管理は汎用 persistence error に変換する。いずれもソース上、候補による成功・commit への変化は確認できなかった。根拠: src/control-server/persistence/task-plan-repository.ts、task-plan-workflow-admission.ts、task-assignee-repository.ts、src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts、claim-reservation-transaction-runtime.ts、claim-reservation-waiting-resume.ts、src/control-server/task-assignment/queue/waiting-task-authoritative-state.ts、src/control-server/workflow/execution-management.ts。
- 報告（未検証）: 観察: reader が未知の Prisma エラーを固定 Error に置き換えるため、P2002 などが外側の汎用 code 判定に渡ることはない。これは従来の未知エラーの正規化と同じ方向であり、調査した route・repository の汎用 code 判定において、削除される Snapshot code が別の製品応答に該当することも確認できなかった。
- 報告（未検証）: 観察: 追加 unit ケースは両 reader の Project 不在と P2002 秘匿、transaction 内 reader の不正 ID・他 Project、異なる Project 間の比較を確認する。更新 DB ケースは欠損 Task と削除済み Node の拒否を固定メッセージで確認する。これらは失敗時の DB ロールバックや、両 reader の全検証分岐を実 DB で実証するものではない。対象: tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts、tests/integration/awop-07-01-conflict-snapshot-read.test.ts、tests/integration/awop-07-01-conflict-input-scope.test.ts。

## Follow-up

- 最終 grouped stage で指定の専用 DB integration を実行し、欠損・削除済み参照の拒否と transaction rollback を確認する。
- 内部診断の区別が運用上必要か確認する。必要な場合は、固定の公開応答と未知エラーの秘匿を維持した診断方法を別途検討する。
