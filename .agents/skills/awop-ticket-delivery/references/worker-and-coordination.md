# Worker実行とCoordination

開発用CoordinatorへTicket Groupを接続するときに読む。[運用手順](../../../coordination/README.md)と[Ticket Lifecycle](../../../coordination/references/ticket-lifecycle.md)を正本にする。製品のTask／Executionを操作する手順ではない。

正式TicketのAC・依存・Write ScopeとGroup Branchを確認してDispatchする。Hostが開始・Report artifact生成を行い、Coordinatorが回収・Summary生成・受入を行う。割当Workerには[Worker Role](../../../coordination/worker.md)を適用し、内部Commandや手書きTask JSONを要求しない。

## Wave末尾の構造レビュー

対象Waveの正式Ticketがすべて受入可能になった後、そのWaveを完了とする前に、統合Snapshotを読み取り専用でレビューする。確認対象は次に絞る。

- ACに不要な抽象化・Layer・Feature Flag・依存がないか。
- File／Moduleの責務、Data所有者、副作用、信頼境界が一貫するか。
- 利用経路を追ったとき、命名・制御フロー・失敗処理が理解できるか。
- 変更箇所が局所化され、関連Testから意図を確認できるか。

詳細な保守性判断が必要な場合は[readable-maintainable-code](../../readable-maintainable-code/SKILL.md)を使う。見た目の好みや行数だけを問題にしない。

改善不要ならSnapshotと根拠をEvidenceへ残す。必要な改善はCanonical AWOP IDを持つ正式Follow-upに分離し、Evidence、非重複Scope、挙動不変のAC、依存、検証を記載する。要件・公開Contract・Schema・認可・依存Packageを変える必要がある場合は、構造整理に紛れ込ませない。

必要なFollow-upの受入まで対象Waveとその成果への依存Gateを保持する。依存のない後続Waveは、正式な依存・Gate・Scopeが成立すれば開始できる。
