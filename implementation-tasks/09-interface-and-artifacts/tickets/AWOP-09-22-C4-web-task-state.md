# AWOP-09-22-C4: CLI受領Taskの状態をWebへ反映する

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/09-interface-and-artifacts.md`
- 対応AC：AWOP-09-22の該当受け入れ条件
- 親：AWOP-09-22
- 依存：AWOP-09-22-C1、AWOP-09-22-C3
- 所有Repository：`awop-web`

## 目的

CLIから受領・進行したTaskの正式状態をWebにも表示し、本人向けの待機理由と成果を確認できるようにする。

## Write Scope

- `src/app/`
- `src/components/`
- `tests/`

## 対象

- [x] CLIで受領したTaskもWeb受領と同じTask状態、実行可否、成果として表示する
- [x] CLIの追加判断待ち、Session不在、再開条件を安全な文言で表示する
- [x] Project権限と本人向け通知の境界を守る

## 対象外

- CLI会話全文、Raw Log、許可画面の複製、WebからのCLI操作代行

## 受け入れ条件

- [x] CLI受領、Worker結果、WAITING、検証・Git成果、完了がWebで正式状態と一致する
- [x] 他Project、他利用者の非公開会話、秘密値を表示しない

## 検証

- [x] 正常・待機・権限拒否の表示と操作Integration
- [x] Typecheck、Lint、Build

## Coordinator Review（先行可能な固定契約・2026-09-30）

C1／C3-D1はDONE。追加判断待ちは既存Task Waiting InfoのANSWER／TASK_ASSIGNEE／PROVIDE_ANSWER、Session不在・失効はRUNNER_RECONNECT／RECONNECT_RUNNERへ投影される。既存Task状態・Read Modelと成果契約は固定済みで、C3本体の残りはRunner送信接続だけ。既存の本人向け状態を使うWeb表示と局所Fixture／権限否定系を先行できる。C3の正式依存は保ち、受入前にはC3送信接続と照合する。両CLI実接続E2Eは親最終Gateでまとめる。C6／C12はDONEでWeb Scopeは解放済み。英語内部Code、Raw Log、CLI会話・許可画面の複製、不要な説明文は追加しない。

## Coordinator Review（attempt 1）

completed Reportを回収し表示Test35件成功・失敗0・skip0とWorkerのTypecheck／Lint／Build成功を確認。C3の送信側は受入可能となり、D1の固定Task Waiting Infoとの接続も確認した。利用者指摘の日本語表示についてPROJECT_ADMINがProject Adminのまま残るためプロジェクト管理者へ変更する。解除条件は英文の正規表現から一般文へ縮約せず、D1が保存する4種の解除条件を意味を保って日本語化する。特に元のCLI Sessionで回答する条件、失効Sessionの置換、配送失敗時の判断要求の再配送を省かない。要件にない安全確認だけで再開できると表示しない。既知の解除条件と不明値の表示を局所Testにまとめ、状態・API・操作機能は増やさない。実E2Eは親Gateへ残す。

## Coordinator Review（attempt 2）

Report回収。管理者表記は修正済み。ただし英文変換表とTest FixtureのSession失効／配送失敗2条件がD1正本の実値と一致せず、実APIでは英語が残る。Control Plane src/control-server/task-assignment/cli-task-waiting-state.ts のWAITING_INFO_BY_RUNNER_REASONにある4つのreleaseConditionを読取専用でそのままFixtureへ使用する。失効の実値は The stale originating CLI Session must be replaced by a current Session before the pending decision can be answered.、配送失敗は The originating CLI Session must reconnect and the pending decision must be delivered before this Task can resume.。架空の英文別名を増やさず現行4条件と意味を保った日本語の対応へ置換する。既存の未加工文字列fallbackへこれら実値を流さない。4条件のうち回答以外は再接続／現行Session置換／判断要求配送という必要条件の表示であり、勝手に十分条件や追加必須操作を断定しない。製品API・Contract変更は不要。

## Coordinator Review（最終受入・attempt 3）

D1正本の4つのreleaseCondition実値と変換表・Fixtureを照合。意味を保った日本語化と管理者表記を確認し、Coordinatorの表示36件成功・失敗0・skip0。WorkerのLogic16件、Typecheck／Lint成功と前回Build成功を確認した。C3とD1はDONEで固定Read Modelの接続を確認済み。実CLI／Web代表E2Eは親最終Gateへ残す。
