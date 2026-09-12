# レビューコメント判定表

レビューコメントは、まず「現行仕様に対する不備の指摘」か「仕様を広げる提案」かを分ける。判断はコメントの強さではなく、正本と実差分の対応で行う。

| 分類 | 必要な根拠 | Coordinatorの扱い |
| --- | --- | --- |
| 必須修正 | 要件節、ADR／Decision、正式TicketのAC、またはSecurity／Transaction／Concurrencyの不変条件に対する具体的な不一致 | 既存の実行TicketのScope内ならそこで修正し、完了済みScopeや別責務なら正式Follow-upへ分離する。元PRのbase／headと非重複Scopeを固定する |
| 正式Follow-up | 仕様上は必要だが、元Ticketの対象外、完了済みScope、別PRの責務、または別Gateに属する | 元Ticketを書き換えて黙って広げず、依存と受入Gateを持つ子／追補Ticketを作る |
| 仕様外／対応不要 | 要件に根拠がない新機能、未要求のOS／Release Evidence、外部操作、または現行Decisionとの矛盾 | コードを変更せず、根拠と必要なら回答方針だけを記録する |
| 未確定 | 正本同士の矛盾、契約未確定、再現条件不足、または人の判断が必要 | Explore／Human Gateへ返す。推測実装、勝手なDecision、`DONE`化をしない |

## チェック項目

1. コメントが指す挙動を最小の再現条件にできるか。
2. 要件・Decisionがその挙動を要求しているか。要求が保存／表示だけなら、Download・Export・復元・共有などを暗黙に追加していないか。
3. 元TicketのAC・対象外・依存・Write Scopeに含まれるか。
4. 元PRの変更だけで発生する不備か、既存main／別PR／環境の問題か。
5. 修正にSchema、Migration、認証・認可、外部Service、Release／Staging Evidenceが必要か。
6. 必須修正なら、既存成果を壊さずに最小のScopeと局所Validationを定義できるか。

## Evidenceの最小形

```text
comment: <PR / file / line / claim>
classification: required-fix | follow-up | out-of-scope | unresolved
spec_evidence: <requirements or ADR/Decision path and section>
ticket_evidence: <formal Ticket path, AC, scope, dependency>
snapshot: <PR base/head and inspected diff>
decision: <fix, create follow-up, defer to gate, or no change>
validation: <local checks; repository-wide CI ownership if deferred>
```

レビュー指摘を受けたこと、Workerが`completed`を返したこと、PRが存在することだけでは、仕様適合やTicketの`DONE`を証明しない。
