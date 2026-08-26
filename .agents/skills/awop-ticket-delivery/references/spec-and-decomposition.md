# 仕様抽出とTicket分解

このReferenceは、依頼や仕様を実装可能なTicket Groupへ変換するときだけ読む。要件・正式Ticket・ADR／Decisionを正本とし、既存Summaryは事実と未確認事項の引き継ぎに使う。

## 読み取り順

1. `AGENTS.md`と対象の`requirements/`を読み、対象領域、信頼境界、外部接続、Acceptanceを特定する。
2. `implementation-tasks/README.md`、対象領域README、対象親Ticket、`implementation-tasks/EXECUTION_ORDER.md`を照合する。
3. 依存Ticket、ADR／Decision、関連Summaryを確認し、正式な依存、決定Gate、子Ticket Gate、Wave Gateを拾う。
4. `git status --short`と必要な範囲の差分を確認し、他Agentの予約範囲と共有ファイルを把握する。

仕様本文にない設計、Status、工数、外部Service、Package、Schema、MigrationをSummaryや過去の実装だけから決めない。未決定事項は、決定者、期限、適用先、未決定のまま実装できる境界を記録する。

## 抽出する契約

最低限、次を親Ticket単位で整理する。

| 項目 | 確認内容 |
| --- | --- |
| Goal | 何を利用可能にするか。正本の目的から変更しない |
| Acceptance Criteria | 正常系、否定条件、Security、Evidence、完了Gate |
| 対象／対象外 | 変更する責務と、隣接領域へ残す責務 |
| 依存 | 明示依存、実装依存、受入・Evidence依存を分ける |
| Validation | Unit、Integration、E2E、Lint、Typecheck、Build、外部接続条件 |
| Risk | 仕様衝突、競合、未決定、外部承認、復旧条件 |
| Evidence | 実行前の計画と、実行後に保存するRepository相対Path |

依存はTicketの`依存`欄だけでなく、実際に呼び出すSchema、State、認可、API、永続化、Runner、画面と、受入時に必要なIntegration／E2Eの順序まで確認する。固定済みContractまたはMockで代替する場合は、その範囲と未検証部分を明記する。

## 親子分解

- 親は成果の境界と全体Gateを持ち、子は独立した実行単位にする。
- 子の合計Scopeは親の対象・Acceptanceを覆うが、親にない機能を追加しない。
- 子ごとにCanonical ID、見積もり、依存、変更Path、Test／Evidence、対象外を確定する。
- 同じFile、Schema、Contract、Migration、設定を複数の未完了子へ予約しない。共有境界を先に固定する子、または順序依存へ戻す。
- 実装前に受入条件を満たせない子、別子の完了を暗黙に必要とする子、外部承認待ちの子は、依存またはGateを明示する。
- 親の完了は子のReport提出ではなく、全子のAcceptance、Evidence、Validation、統合確認をCoordinatorが確認した後に判定する。

## 分解結果の引き継ぎ

Coordinatorへ渡す分解表には次を含める。

```text
Parent: <canonical ticket id>
Group: <group id>
Integration target: <branch and repository target>
Children: <id, estimate, dependency, owner, scope>
Acceptance coverage: <parent AC -> child/test/evidence>
Unresolved decisions: <decision, owner, deadline, blocker>
Wave / Gate: <entry condition and exit condition>
```

子Ticket本文、領域README、`EXECUTION_ORDER.md`、Traceability、Decision Checkerの更新は、Taskのwrite scopeに含まれる場合だけ行う。含まれない場合はCoordinatorへのfollow-upとして返し、Workerが正本を直接編集しない。
