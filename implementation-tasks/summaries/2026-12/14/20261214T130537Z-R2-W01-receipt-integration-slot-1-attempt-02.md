# R2-W01-receipt-integration 実行Summary

- Task: R2-W01-receipt-integration
- Worker: slot-1
- Attempt: aa23bac1-44a7-4d75-972a-2df60ed27ff7
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-14T13:05:37.033Z

## 実行結果

指定された未コミット差分をAWOP-17-01-C2〜C4、§16.5、§18.2、AC-06・37と静的に照合した。前回6件のうち、①保守中の受付拒否はWeb・Runnerとも確定失敗へ変更、②Runnerの受領送信時の契約どおりの401は保留解除、③確定済み受領後の再割当は明示した新操作IDと受領可能状態を確認、④画面切替後の確定失敗は元の操作記録だけを削除、⑤照会時のPROJECT_ACCESS_DENIEDと認証拒否は個別に案内、⑥担当変更・解除の結果不明時は再送を抑止する変更を確認した。再割当、遅延応答、照会拒否には下記の残存問題がある。3リポジトリのProtocol固定版は7642fd65bで一致。サーバーは本人・Project・現在の権限・復元世代・元の受領記録を照合し、Runnerは要求内容と元のセッションも確認する。照会経路から新規受領へ進む処理は認めなかった。Runnerのruntime.rs、runtime/app.rs、runtime/recovery_session.rs、transport/http.rsも確認し、macOSの通常起動・再接続から保留照会への接続と、隔離不能時の新規作業拒否を区別した。自動照会は同一セッションで1回に限られ、失敗後は明示的な再照会または再接続が必要。実行試験は禁止されているため、専用DB、実ブラウザ、実端末での復旧は今回独立に検証していない。OS側の選択通信許可、実登録、本番受領、別工程の受領専用APIは評価対象外とした。

## 変更Path

- なし

## 検証

- git --no-optional-locks diff --no-ext-diff --no-textconv --stat HEAD -- <指定対象パス>: Control Plane、Web、Runnerの未コミット差分を確認した。
- git --no-optional-locks ls-files --others --exclude-standard -- <指定対象パス>: 指定対象に未追跡ファイルはなかった。
- git --no-optional-locks diff HEAD -- <指定対象ファイル>: 受領、照会、DB障害分類、画面状態、Runnerの起動・送信制御に関する差分を確認した。
- rg -n --heading / nl -ba -w1: 前回の独立レビュー、正式Ticket、要件、設計、呼び出し元、永続化処理、関連テストの記述を照合した。ファイル変更、実行試験、外部接続は行っていない。

## Findings

- 報告（未検証）: [P1] Runnerで受領応答を失った後に担当解除されると、失効した操作が後続の受領・再開を遮断する。awop-runner/crates/awop-runner/src/transport/cli_task_read.rs:386-397、runtime/task_cli.rs:471-501、runtime.rs:392-406。受領確定後、照会前に未開始の実行を担当変更で解除すると、awop-control-plane/vendor/workflow/awop-workflow/src/assignment_change.rs:146-170が実行と指示を無効化し、runner_receipt.rs:97-103はOPERATION_STALEを返す。RunnerはこれをInvalidResponseに変換してpendingReceiptを保持するため、同じ本人への再割当後も新しい操作IDを使えず、別Taskの受領・再開も拒否する。C4とAC-06に従い、元の操作の失効を確定できる応答と、照会不能・権限拒否を区別し、失効確認後に後続操作を許可する必要がある。
- 報告（未検証）: [P1] Webで確認済みの受領を解除して同じ本人へ再割当すると、新しい受領画面を開けない。awop-web/src/app/project-dashboard/task-assignee.tsx:40-45、114-124。応答消失後の照会成功で実行のダイジェストを保存し、別画面から担当解除と本人への再割当を済ませてから元のタブを再読み込みすると、現在の担当者が本人なので古い記録が残る。旧実行は無効化済みのため、awop-control-plane/vendor/workflow/awop-workflow/src/web_receipt.rs:93-121の照会はStaleとなり、画面は結果不明を繰り返す。C3とAC-06に従い、確認済みの旧受領については、最新の版と未受領状態から再割当を識別する必要がある。
- 報告（未検証）: [P1] 隔離条件によって送信できないRunnerの新規受領でも、送信拒否より先に保留記録を永続化する。awop-runner/crates/awop-runner/src/runtime.rs:819-829、1238-1256、runtime/task_cli.rs:655-692、transport/cli_task_read.rs:354-356、state/cli_task.rs:503-515。通常のReceiptOnly経路で受領操作を行い、記録保存後からNotSentを処理するまでにRunnerが停止すると、サーバーへ送られていない操作が再起動後も残る。照会先には記録がなく、自動照会でも解消できない。C4の復旧条件に従い、既存操作の照会を維持しつつ、新規送信が許可されない経路では保留記録の作成前に拒否する必要がある。
- 報告（未検証）: [P2] Webで画面切替後に届いた担当変更の成功応答を破棄すると、さらに担当者が変わった場合に保留状態から戻れない。awop-web/src/app/project-dashboard/task-assignee.tsx:105-113、181-188、198-212。担当者Bへの変更を送信して別Taskへ移動し、成功応答を受けた後、元のTaskを開く前に別の利用者が担当者Cへ変更すると、世代判定で最初の成功応答が破棄され、保存されたBと最新のCが一致しないため再読み込みを繰り返しても編集できない。C3と§16.5に従い、確定失敗と同様に、元の操作に一致する成功応答も画面更新とは独立して記録へ反映する必要がある。
- 報告（未検証）: [P2] Runnerの受領照会前にProject参加権限が失効すると、権限拒否を再認証が必要な障害として案内する。awop-runner/crates/awop-runner/src/transport/cli_task_read.rs:375-385、490-498、runtime/task_cli.rs:170-184。Membership失効時はawop-control-plane/vendor/project-access/awop-project-access/src/bindings/setup.rs:35-44の事前照会が成立せず、crates/awop-control-plane/src/runner_repository_setup.rs:74-77、172-175が403とRUNNER_REPOSITORY_SETUP_ACCESS_DENIEDを返す。Runnerは401と403を一律AuthenticationRequiredにするため、受領照会のPROJECT_ACCESS_DENIED処理には到達しない。C4に従い、事前照会の権限拒否も識別し、再送を止めたままProject権限の確認を案内する必要がある。
- 報告（未検証）: [P2] Runnerの受領送信後にセッションが交代すると、確定したDB保存失敗を結果不明として保持する。awop-runner/crates/awop-runner/src/transport/cli_task_read.rs:470-508、runtime/task_cli.rs:670-696。送信済みのRECEIVEに対し、セッション交代後にDB_WRITE_FAILEDまたはDB_TEMPORARILY_UNAVAILABLEが返ると、401専用の判定を通過した後、current()がDB応答の分類前に終了する。保留記録が残り、未保存なので元の操作を照会しても解消できない。§16.5とC4に従い、元の要求に対応する確定失敗は成功結果の適用とは分けて判定し、一致する保留記録だけを解除する必要がある。現行の隔離不能時の通常経路では新規送信自体が拒否されるため、送信可能な経路に限定した指摘である。

## Follow-up

- なし
