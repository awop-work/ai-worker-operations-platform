# AWOP-13-06: 認証失効、複数Runner、Task Group規則の決定

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/02-project-access.md` 4.2〜4.5、`requirements/05-local-runner.md` 8.1〜8.6、`requirements/06-task-assignment.md` 9.1〜9.4
- 対応AC：AC-03、AC-06、AC-07、AC-08、AC-17、AC-19、AC-20、20.1
- 依存：AWOP-13-02

## 目的

実行中の権限変更と複数Runner選択、Task Groupの部分失敗を一意に扱える規則へ確定する。

## 対象

- [x] OAuth Sessionの有効期限、失効、Logout、code再利用拒否の規則を決める
- [x] Role、Capability、Repository Binding、Provider許可が途中失効した場合の動作表を決める
- [x] 複数RunnerからClaim対象を選ぶ条件とBinding時点を決める
- [x] Task Groupの全子Task受領、部分失敗、Cancel、解放の原子性を決める
- [x] 最後のProject AdminとRequester離脱時の処理を決める

## 対象外

- 認証、Runner、Task Assignmentの実装
- 仕様にない強制引き継ぎ機能

## 受け入れ条件

- [x] 各Eventと現在状態の組合せに、継続、停止、取消、再認証のいずれかが定義される
- [x] Project Scopeと権限を失った処理が新しい副作用を起こさない
- [x] 複数RunnerとTask Groupの結果が決定論的である

## 検証

- [x] 動作表の全分岐Review
- [x] AC-03、06〜08、17、19、20との照合
- [x] 未定義状態と矛盾の検査

## 実装メモ

状態とEventの小さな表で決定する。汎用Policy Engineは導入しない。
