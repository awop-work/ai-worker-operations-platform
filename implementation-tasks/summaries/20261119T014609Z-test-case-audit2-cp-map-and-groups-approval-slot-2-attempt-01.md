# test-case-audit2-cp-map-and-groups-approval 実行Summary

- Task: test-case-audit2-cp-map-and-groups-approval
- Worker: slot-2
- Attempt: 9f2f27a2-afd9-4e95-bca3-27939ecf8db4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T01:46:09.537Z

## 実行結果

固定HEAD e093d39b45979b5e05303a6bb7f6600b8e4b0c6fを確認し、指定49宣言をそれぞれ一度ずつ判定した。実製品経路または代替テストとの同等性を確定できないケースは未判定とした。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f。指定された固定リビジョンと一致。
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|136|残す|呼出元の一致申告を信頼して不正に自動適用する、または不一致を見落とす故障を検出する。|src/control-server/analysis/map-change-approval-evaluation.ts:127、src/control-server/persistence/map-change-approval-reader.ts:1140、requirements/08-maps.md:108: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|157|未判定|別名フィールドとnullの優先順位が実際の保存済み入力で必要か未確認。削除判断にはreaderが返す形と既存データの互換条件の照合が必要。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:157、src/control-server/analysis/map-change-approval-evaluation.ts:127: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|182|未判定|複合入力の形とエラー優先順位のうち、実際に到達可能な入力および外部観測可能な契約が未確認。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:182、src/control-server/analysis/map-change-approval-evaluation.ts:127: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|200|未判定|他Project拒否は必要だが、getterやProxyの異常が製品入口に到達する根拠と、Project境界を同等に検証する代替を確認できていない。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:200、src/control-server/analysis/map-change-approval.ts:186: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|232|未判定|指紋形式の一致で自動適用する条件はテストされるが、実readerがこの形を返すかと代替カバレッジが未確認。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:232、src/control-server/persistence/map-change-approval-reader.ts:1095: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|257|未判定|未確認identityの検出は重要だが、無効な確認値や読取順序が実製品で観測可能か、近接ケースとの同等性を確認できていない。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:257、tests/unit/awop-08-09-c0-map-change-approval.test.ts:510: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|270|未判定|mergeとsplitが競合する入力、無効な確認フラグの実到達性と順序の契約が未確認。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:270、tests/unit/awop-08-09-c0-map-change-approval.test.ts:510: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|284|未判定|承認要求の短絡は安全性に関係する一方、文字列変換回数や例外伝播を必要とする実入力を確認できていない。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:284、src/control-server/analysis/map-change-approval-evaluation.ts:128: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|299|削除可|呼出元の一致申告だけで承認なしに自動適用しない条件は136行でも検証される。分類やフラグの追加assertionは、この安全条件に対する独立した代替を要しない。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:136、src/control-server/analysis/map-change-approval-evaluation.ts:127: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|310|未判定|公開モジュールからの再export有無だけでは権限境界への到達を判断できない。実際の利用側と、この公開面を固定する契約の確認が必要。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:310、src/control-server/analysis/map-change-approval.ts:14: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|321|未判定|再読込成功時の自動適用は136行でも検証されるが、requestのProject contextとChange Set IDがreaderへ渡る点の代替検証を確認できていない。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:321、tests/unit/awop-08-09-c0-map-change-approval.test.ts:136、src/control-server/analysis/map-change-approval.ts:209: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|362|残す|複数のVerified Impactの一部だけが対応Snapshotと一致するとき、全件一致と誤判定すればMapが不正に自動適用される。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:406、src/control-server/persistence/map-change-approval-reader.ts:711、requirements/08-maps.md:108: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|421|残す|承認済み理由と現在の再検査理由が異なる場合、古い承認を流用すると未承認の変更が適用される。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:421、src/control-server/analysis/map-change-approval-evaluation.ts:150: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|468|残す|保存済みのGateやEvidenceとして不完全なprojectionが渡った際、承認または根拠を誤認して自動適用する故障を防ぐ。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:468、src/control-server/analysis/map-change-approval.ts:186: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|510|残す|未確認のNode identity、merge、splitをAssignee判断に回せなければ、不確かなMap変更が自動適用される。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:510、src/control-server/analysis/map-change-approval-evaluation.ts:128、requirements/07-conflict-and-gates.md:292: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|527|残す|Evidenceがない変更のBaseline更新を許すと根拠のないMapが採用される。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:527、src/control-server/analysis/map-change-approval-evaluation.ts:135: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|535|残す|Map VersionまたはRemote Commitが変化した後に古いChange Setを適用すると現在の基準と不整合になる。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:535、src/control-server/analysis/map-change-approval-evaluation.ts:96: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|550|未判定|永続化されたChange Set形状とOPEN Gate再利用が実reader経路で同等に検証されるか、代替テストのassertionを確認できていない。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:550、src/control-server/persistence/map-change-approval-reader.ts:1140: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|577|残す|Assigneeが決定できない場合のRequesterまたはProject Adminへの引継ぎが壊れると、適切な人に判断が届かない。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:577、src/control-server/analysis/map-change-approval-approver.ts:81: 読み取りによる判定
- CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|596|残す|OPEN、承認、却下、差戻しのGate状態を誤って解釈すると、却下済み変更の適用や再提出の停滞につながる。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:596、src/control-server/analysis/map-change-approval-evaluation.ts:150: 読み取りによる判定
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|144|残す|競合判定の5結果を作成できなくなると、依存・待機・競合・人の判断が適切に表現できない。|tests/unit/awop-07-03-conflict-decision.test.ts:144、src/control-server/conflict/conflict-decision.ts:18: 読み取りによる判定
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|177,207|残す|理由、解除条件、Evidenceが欠落または空の判定を保存可能にすると、後続判断を説明・再評価できない。|tests/unit/awop-07-03-conflict-decision.test.ts:177、tests/unit/awop-07-03-conflict-decision.test.ts:207、src/control-server/conflict/conflict-decision.ts:306: 読み取りによる判定
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|231|残す|結果に必要な相手Taskや対象Nodeが欠ける、またはNO_CONFLICTに矛盾する参照があると、誤った競合処理につながる。|tests/unit/awop-07-03-conflict-decision.test.ts:231、src/control-server/conflict/conflict-decision.ts:336: 読み取りによる判定
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|278|残す|別ProjectのSnapshotを判定に結び付けるとProject境界を越えた判断になる。|tests/unit/awop-07-03-conflict-decision.test.ts:278、src/control-server/conflict/conflict-decision.ts:194、src/control-server/conflict/conflict-decision.ts:336: 読み取りによる判定
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|304|削除可|有効な判定をRepositoryで作成しSnapshotに結び付けて読む同等の正常経路を実DBテストが検証する。|tests/unit/awop-07-03-conflict-decision.test.ts:304、tests/integration/awop-07-03-conflict-decision-persistence.test.ts:178: 読み取りによる判定。代替は専用DBを有効にした場合に実行される。
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|351|削除可|別Projectと不存在の読み取りがともにnullとなる条件を実DBテストが検証する。|tests/unit/awop-07-03-conflict-decision.test.ts:351、tests/integration/awop-07-03-conflict-decision-persistence.test.ts:192: 読み取りによる判定。代替は専用DBを有効にした場合に実行される。
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|433|残す|判定作成後にSnapshotが改変された場合、整合性検証前に保存すると誤った入力に基づく判定が永続化される。|tests/unit/awop-07-03-conflict-decision.test.ts:433、src/control-server/persistence/conflict-decision-repository.ts:233: 読み取りによる判定
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|490|残す|保存済みSnapshotが改変された場合に読み取りを拒否しなければ、後続処理が不整合な判定を利用する。|tests/unit/awop-07-03-conflict-decision.test.ts:490、src/control-server/persistence/conflict-decision-repository.ts:278: 読み取りによる判定
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|541|残す|Snapshot外のTask・Nodeや偽の決定者を保存すると、対象範囲と監査上の主体が誤る。|tests/unit/awop-07-03-conflict-decision.test.ts:541、src/control-server/persistence/conflict-decision-repository.ts:233、src/control-server/persistence/conflict-decision-repository.ts:242: 読み取りによる判定
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|631|削除可|古いRestore Generationで判定を保存しない条件は実DBテストが拒否と保存不存在の両方を検証する。|tests/unit/awop-07-03-conflict-decision.test.ts:631、tests/integration/awop-07-03-conflict-decision-persistence.test.ts:209: 読み取りによる判定。代替は専用DBを有効にした場合に実行される。
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|676|未判定|古いGenerationと不正JSONの優先順位、およびgetter例外の秘匿が実際に必要な境界か未確認。実DBの不正JSONロールバックは優先順位と例外秘匿までは検証しない。|tests/unit/awop-07-03-conflict-decision.test.ts:676、tests/integration/awop-07-03-conflict-decision-persistence.test.ts:234: 読み取りによる判定
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|704|残す|DBまたは保存レコードの読み取り例外がそのまま伝播すると、内部詳細が利用側へ漏れるおそれがある。|tests/unit/awop-07-03-conflict-decision.test.ts:704、src/control-server/persistence/conflict-decision-repository.ts:416: 読み取りによる判定
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|720|未判定|一覧結果のProxyのmapアクセス失敗が実DB結果として到達するか未確認。通常のDB例外秘匿を検証する704行とは発生箇所が異なる。|tests/unit/awop-07-03-conflict-decision.test.ts:720、tests/unit/awop-07-03-conflict-decision.test.ts:704、src/control-server/persistence/conflict-decision-repository.ts:463: 読み取りによる判定
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|732|未判定|独自mapを持つ配列がSnapshotとして実製品経路に到達する根拠と、その変換結果を保証する要件を確認できていない。|tests/unit/awop-07-03-conflict-decision.test.ts:732、src/control-server/persistence/conflict-decision-repository.ts:233: 読み取りによる判定
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|82|残す|他Projectの内容を比較に混ぜる場合の拒否と、観測失敗を差異として扱う場合の両方が壊れると、誤って取消完了または予約解放に進む。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:82、src/control-server/task-assignment/cancel-review-state-machine.ts:316、requirements/07-conflict-and-gates.md:327: 読み取りによる判定
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|100|残す|Worktree、Commit、Remote Branch、PR、基準Branchの確認済み内容がSnapshotと一致してもNO_DIFFにならなければ、不要なReviewが発生する。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:100、src/control-server/task-assignment/cancel-review-state-machine.ts:316、requirements/07-conflict-and-gates.md:327: 読み取りによる判定
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|122|残す|未確認Git操作とWorktree差異があるときReviewに進まず予約を解放すると、未確認変更との競合を許す。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:122、src/control-server/task-assignment/cancel-review-state-machine.ts:316、requirements/12-acceptance-scenarios.md:241: 読み取りによる判定
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|139|残す|未確認操作に呼出元がconfirmedを付与して確認済みと偽装できると、差異検査を通過し予約を早期解放し得る。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:139、src/control-server/task-assignment/cancel-review-state-machine.ts:316、requirements/12-acceptance-scenarios.md:241: 読み取りによる判定
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|157|残す|SnapshotがないのにRemote観測だけでNO_DIFFと判断すれば、根拠なく予約を解放する。Human Gateを作らない条件も確認する。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:157、requirements/12-acceptance-scenarios.md:249: 読み取りによる判定
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|169|統合後削除可|Snapshotも観測もない場合のREVIEWと空観測を157行のテストに追加してから削除する。157行の既存入力はRemote観測があるため現状では同じ条件を検証しない。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:157、tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:169: 読み取りによる判定
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|178|残す|取消Reviewの二択と各選択時の状態・Remote確認要否が変わると、誤ったWorkflowや予約状態に進む。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:178、src/control-server/task-assignment/cancel-review-state-machine.ts:421、requirements/12-acceptance-scenarios.md:243: 読み取りによる判定
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|195|未判定|Repositoryに特定名のメソッドがないことだけではRemote操作が実行されない証明にならない。実際の呼出し境界と代替検証の確認が必要。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:195、src/control-server/persistence/cancel-review-repository.ts:115: 読み取りによる判定
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|278|未判定|実DBテストはCANCELEDと予約解放を確認するが、unitが確認する状態履歴の記録を同等に検証していない。履歴の代替検証を確認してから判断する。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:278、tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:316: 読み取りによる判定
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|299|削除可|未確認Git操作からOPEN Reviewを作り、TaskをCANCELING、予約をREVIEWに保つ同じ状態変更を実DBテストが検証する。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:299、tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:346: 読み取りによる判定。代替は専用DBを有効にした場合に実行される。
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|355|未判定|実DBテストも非Assigneeを拒否するが、unitが明示する拒否後のReview OPEN状態まで同等に確認する代替を確認できていない。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:355、tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:404: 読み取りによる判定
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|372|未判定|Resume先がない場合の拒否とTaskのCANCELING維持は実DBテストも検証するが、Reviewの状態とversionが変わらないことの代替検証が未確認。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:372、tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:404: 読み取りによる判定
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|391|残す|KEEP_CHANGESの引継ぎが失敗した場合にReviewや予約の更新だけが残ると、再開できないまま状態が進む。例外も秘匿する必要がある。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:391、src/control-server/persistence/cancel-review-repository.ts:97: 読み取りによる判定
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|422|残す|KEEP_CHANGES成功時に通常Workflowへの引継ぎが欠けたり誤ったTask・Assigneeを渡したりすると、変更を残したTaskが再開されない。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:422、src/control-server/persistence/cancel-review-repository.ts:82、requirements/07-conflict-and-gates.md:329: 読み取りによる判定

## Findings

- 報告（未検証）: 削除可とした実DB代替テストは、専用DBの条件が満たされない場合にskipされる。今回それらを実行していないため、CIで実行されることや成功は確認していない。
- 報告（未検証）: 取消Reviewのunit 391行はテスト用transaction runnerによるロールバックの確認であり、実DBでのトランザクション原子性そのものを証明するものではない。
- 報告（未検証）: requirementsは契約で指定された正本リポジトリのローカルコピーを参照した。外部サービスには接続していない。

## Follow-up

- 未判定ケースは、各CASEに記載した実製品入力の到達性、契約、または代替assertionを確認したうえで再判定する。
- 削除可の実DB代替について、専用DBを使う必須CI Gateでskipされず実行されることを確認する。
