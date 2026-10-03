# AWOP-09-24: Project削除と管理者による参加者削除

- 状態：DONE
- 見積もり：10人日（子Ticket合計）

- 優先度：P1
- 対応要件：2026-09-30の利用者依頼、requirements/02-project-access.md §4.3／4.5、requirements/09-interface-and-artifacts.md Project設定

## 目的

管理者がProject設定からProjectと参加者を実際に削除できるようにする。

## 対象と分解

- C0: Browser APIの削除契約（1人日）
- C1: 管理者による参加者削除のServer操作（2人日）
- C2: Project削除のServer操作（4人日）
- C3: Project設定の削除UIと2段階確認（3人日）

## 受け入れ条件

- [x] Project設定に管理者用のProject削除ボタンを設置し、確認モーダルから名前入力付き最終モーダルへ進める
- [x] 正式なProject名が一致するときだけ最終削除を実行でき、Server側も現在の名前と管理者権限を照合する
- [x] 参加者一覧から管理者が対象参加者を削除でき、確認モーダルに対象名を示す
- [x] ServerでProject越境・非管理者・古い状態・最後の管理者を失う操作を拒否する
- [x] 参加解除で対象ProjectのBrowser／Runner権限を失効し、Taskを安全に待機させ、他Projectを維持する
- [x] 削除成功後は最新のProject／参加者一覧へ反映し、失敗・再送・二重送信を安全に扱う
- [x] 専用DBの否定系・競合確認とWebの実操作を最終Snapshotで確認する

## 対象外

本人の脱退、GitHub Repository削除、Remote Branch／PRの削除、Local Worktree削除、ユーザーアカウント削除。09-21／09-22の要件を本Ticketへ拡張しない。

## DecisionとGroup

利用者はAWOP内Data／保存ファイルの復元不可削除と実行中Task／未完了Git操作がある場合の拒否を承認済み。GitHub RepositoryとLocal作業ファイルは維持する。UIの形状・管理者用参加者削除は確定済み。Web専用Group Branch coordination/awop-09-23-project-removal、既存受入済みSnapshot 96edca6を基準とし、09-21／09-22の元差分は保持する。Integration targetは既存方針のdevelop、存在しないRepositoryはmain。外部接続・Push・Mergeは本Ticket開始から推定許可しない。

## 改番履歴

利用者指定によりAWOP-09-23からAWOP-09-24へ改番。旧番号のWorker attempt／Report／Summaryは監査記録として保持し、同じ成果を引き継ぐ。既存Group Branch・Test Path・ローカル配布実体の名称は履歴として維持する。

## Coordinator親受入・構造確認（2026-10-01）

C0／C1／C2／C3の全子を実差分と個別ACで受入。Contract、Server認可・専用DB、実Chrome操作を対象最終Snapshotへ対応付けた。Protocol 14ae475、Control Plane 4ac8bbc／57e77ee、Web 7b32720に受入済み差分を保全。C1 DB4/4、C2 DB4/4、C3 API／render39/39、型検査・対象Lint・diff check、直前の警告なしWeb Build成功。Chrome標準幅／390pxで確認し不可逆削除は操作せず、書込結果は専用DB・正式API境界で検証。

Wave構造確認ではBrowser API契約とServer認可、DB・Artifactの所有境界、共有確認Dialog、失敗・再送結果の責務を追跡した。Recovery永続化は削除中断のACに必要な範囲。新しいArchive／復元UI、一般Retention、外部Git削除、他User／Projectの削除、追加Provider許可は導入していない。追加の構造修正は不要と判断。実装受入は完了、公開PR引渡しは別工程として準備する。

## PR引渡し完了

仕様PR #231（main）、Protocol PR #11（main）、Control Plane PR #121（develop）、Web PR #25（develop）をReadyで作成。C4／C5を受入済み。最新developと公開Protocol固定の最終Snapshotで専用DB8/8、CP局所40件、Web39件、型検査・Build・clean install成功。最初のDB実行はPrisma生成不足で失敗し、Hostで生成後に8件成功、skipなし。Mergeは行っていない。

## CI失敗と再開

利用者指摘により完了報告を訂正。公開PRは作成済みだがControl Plane #121のCritical database gatesとWeb #25のcheckが失敗。C6／C7で元PR HeadへCI原因修正し、最終CI成功までIN_PROGRESSを維持する。Protocol #11は成功、仕様 #231はチェック未登録。PR作成済みとCI受入完了を区別する。

## 完了記録の復元（2026-10-03）

仕様Commit `8bdf7b1ebf35e899513c553c1d7913aa5955b206`に親・C6・C7のDONEと最終CI成功を確認した記録が残っていたが、mainへ未反映だった。C6／C7の既存受入記録を復元し、親の全機能AC・専用DB8/8・Web39件・型検査・Buildの受入記録と照合した。最終Control Plane Head `b908d2c` のrun `36768493069`は通常check・Critical database gatesともSUCCESS、Web Head `1daa347`のrun `36768500947`、Protocol Head `361d659`のrun `36768485161`もSUCCESS。定期Database matrixはPRの実行対象外、仕様PR #231はチェック未登録。

統合済みRuntimeの実差分にもCI修正が含まれることを確認した。今回は受入記録の復元であり、製品修正・外部CI照会・再検証・Push／Mergeは行っていない。
