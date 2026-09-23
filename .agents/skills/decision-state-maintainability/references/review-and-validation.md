# レビューと検証

構造変更は「読みやすくなった」だけでは完了にしない。分岐・状態を整理するときは、以前の優先順位や副作用を変えやすいため、振る舞いを先に固定する。

## 変更前に記録する

- 正常outcome。
- 各reject／waiting／error outcome。
- 境界値、null／missing、unknown enum、stale version／session／generation。
- 同時に複数条件が失敗する場合の優先reason。
- DB／外部I/Oの回数と順序。
- transaction、lock、CAS、retry境界。
- cleanup、rollback、resource release。
- idempotent replay／duplicate handling。

既存Testがこれらを表していない場合は、変更Riskに応じてcharacterization testを先に追加する。

## 分岐変更

nested ternary、guard chain、boolean expressionを整理するときは、真理値の全組合せを無条件に列挙するのではなく、要件上意味のあるDecision行を確認する。

特に確認するもの:

- fail reasonの優先順位が変わっていない。
- short-circuitによって以前呼ばれなかったI/Oを呼ぶようになっていない。
- parser／getter／clock等の評価回数が変わっていない。
- errorをthrowする時点が変わり、後続副作用が発生していない。

## State Machine変更

State transition表を作り、少なくとも次を確認する。

| 種類 | 確認 |
| --- | --- |
| 有効遷移 | 以前許可された遷移が維持される |
| 無効遷移 | fail-closedのまま拒否される |
| terminal | 完了・取消等から不正に復帰しない |
| retry | retry可能／不可の区別を維持する |
| stale | 古いExecution／Version／Sessionを受け付けない |
| recovery | restart／reconnect後のauthoritative stateを維持する |

## Canonicalization変更

aliasを境界へ集約・削除するときは、参照検索だけでなくpublic contract、Protocol、永続Data、migration、fixture、dynamic registrationを確認する。

内部canonical formに変換した後は、Domain decisionが旧alias名を参照していないことを確認する。

## Transaction / I/O変更

抽出後も次を維持する。

- 同じtransaction／isolation levelで実行されるべきreadとwrite。
- lock取得順。
- current authoritative stateの再確認。
- mutation前のauthorization。
- partial writeを残さない条件。
- external effectのidempotencyと通知喪失時のreconciliation。

## UIのChoice／State変更

Choice固有payloadをunion化する場合、表示、入力required条件、submit可否、request bodyが同じDecision定義に対応することを確認する。UI制御をServer authorizationの代わりにしない。

## レビュー報告

指摘は次を揃える。

1. Path／対象Decision。
2. 観察した構造。
3. 根本負債: implicit state、decision scatter、boolean soup、responsibility concentration等。
4. 変更時に起こり得る具体的な漏れ。
5. 最小の改善境界。
6. 維持する挙動と検証方法。

構文上のsmellしか確認できない場合は、correctness defectとして断定しない。一方、同じDecisionの追加時に複数箇所の同期修正が必要、invalid stateを型上作成できる、state transitionが複数Moduleで食い違う等を確認できた場合は、その具体的なChange Riskを示す。

## 完了確認

- 新しいDecision軸を追加したときにどこを変更するか説明できる。
- Domain decisionがtransport／DB shape／compatibility aliasを直接読まずに理解できる。
- 不正Stateの表現可能性が減っている。
- 同じbusiness ruleの所有者が明確になっている。
- 必要なSecurity／stale／retry／atomicityの分岐は削られていない。
- 対象Test、型検査、Lint、必要なIntegration Testを実行し、未実行範囲を明記している。