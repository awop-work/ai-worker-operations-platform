# R2-W00-container-check 実行Summary

- Task: R2-W00-container-check
- Worker: slot-3
- Attempt: c7489fc1-cd64-4905-a316-5be088a20109
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-14T07:44:47.757Z

## 実行結果

採用済みのコンテナ版設計を配布・セキュリティの観点で机上検証しました。再起動・再作成、3経路の配布検証、隔離不能時の受領拒否は要件と整合しています。更新コマンドの記載不一致と、読み取り制限の確認手順不足を指摘します。担当者本人の承認と実機試験は未確認です。

## 変更Path

- なし

## 検証

- git --no-optional-locks status --short --untracked-files=all -- 指定20ファイル: 変更11ファイルと新規Summary 3件を確認。
- git diff --no-ext-diff --no-textconv --unified=0 HEAD -- 対象文書: HEADとの差分を照合し、採用方式と更新コマンドの記載を確認。
- nl -ba -w1 および rg -n --heading による指定文書の机上照合: 個人・チームの再起動と再作成、配布3経路、CLIの5操作、隔離不能3条件を照合。実装、ビルド、テスト、外部接続は実施していません。

## Findings

- 報告（未検証）: 【要修正・中】detailed-design/ui/README.md:401,410 と requirements/13-decisions.md:65 は更新操作を `awop update` に確定していますが、requirements/17-second-release.md:346 に `awop-runner update` の例が残っています。採用したCLIだけを導入した環境では、この例から更新を開始できる保証がありません。requirements/05-local-runner.md:195 の操作案内と整合するよう、例を `awop update` に統一してください。
- 報告（未検証）: 【確認手順不足・中】detailed-design/infrastructure/README.md:67,72-74 は工程別の読み書き制限を採用していますが、具体的な試行は登録情報の読み取りとソースへの書き込みに限られます。例えば許可外の別リポジトリを読み取れる状態でも、記載された通常起動時の確認を通過できます。requirements/05-local-runner.md:167,237 の境界を検証するため、許可外の模擬ファイルをAI CLIとテストの双方から読み取れないことを確認項目に加えることを推奨します。
- 報告（未検証）: 【再起動・整合】個人導入のAと共通設定から各自が登録したA・Bについて、Aが受領を一時停止して同じコンテナを再起動する例を照合しました。Aの登録、ID、許可、一時停止を維持して自動再接続し、Bの登録に影響しません。新規受領や重い解析は開始せず、中断作業はCheckpoint・作業ツリー・操作履歴・Git状態の一致時だけ新しい実行IDで再開します。不一致なら待機し、取消済みなら再開しません。detailed-design/ui/README.md:399,406-408、basic-design/06-runner-and-maps.md:38-46、requirements/12-acceptance-scenarios.md:397-400。
- 報告（未検証）: 【再作成・整合】Aのコンテナを作り直すと登録情報と許可を失い、個人は再導入、チームは組み込み済み本体を使用します。置き換えコード発行だけ、期限切れ、登録失敗では旧登録と名前を維持します。成功時だけ新ID登録と旧登録の失効を同時に確定し、旧認証情報・セッション・全連携を無効化します。履歴を残し、中断作業と旧結果を新IDへ移さず、再許可まで受領停止とします。Bや置き換え対象外の登録は維持します。detailed-design/ui/README.md:409、requirements/05-local-runner.md:213-225、requirements/12-acceptance-scenarios.md:401-405。
- 報告（未検証）: 【配布3経路・整合】個人導入、チームのビルド時組み込み、手動更新のそれぞれで、不正署名、署名済み一覧と本体のSHA-256不一致、署名または対象チェックサムの欠落を独立に想定しました。配布物と別に用意した固定公開鍵で一覧を検証し、版・CPU・ファイル名に対応する値が照合できなければ、対象CLIを一度も起動せず処理を中止します。更新失敗時は旧版と設定を保持します。detailed-design/infrastructure/README.md:57,65,71、requirements/10-deployment-and-quality.md:172、requirements/12-acceptance-scenarios.md:494。
- 報告（未検証）: 【5操作・整合】`awop pair` は証明書検証失敗、期限切れ、使用済みコードを拒否し、成功直後も受領停止。`awop allow` は本人の許可、保存、接続、実行準備を確認し、他人の担当Taskを拒否。`awop status` は秘密情報を表示せず復旧方法を案内。`awop update` は検証成功時に登録・許可・一時停止を継承。`awop uninstall` は解除応答紛失時に停止と再試行情報を維持し、失効確認後だけ対象Runnerの専用資産を削除します。detailed-design/ui/README.md:405-413、requirements/05-local-runner.md:44-52,229-233。
- 報告（未検証）: 【隔離不能3条件・整合】許可済みリポジトリで、①専用領域の模擬登録情報をAIまたはテストから保護できない、②工程別マウントで読み書きを制限できない、③同じ実装工程でAI専用の模擬接続先をテストから遮断できない、の各条件を単独で想定しました。いずれも実装Taskとリポジトリ由来コマンドの受領を拒否し、設定手順を表示します。通常時もテスト通信は既定で拒否し、localhost・LAN・リンクローカルを含め本人が許可した宛先と用途だけを認めます。detailed-design/infrastructure/README.md:66-74、requirements/05-local-runner.md:171-175,237-239、requirements/12-acceptance-scenarios.md:304-306。
- 報告（未検証）: 【未確認】implementation-tasks/17-phase-2/tickets/AWOP-17-08-C1.md:3,39,48 はIN_PROGRESSで担当者確認が未チェックとなっており、前回レビューの完了扱いに関する指摘は現行差分で解消しています。今回の机上検証は人による承認を証明しません。親チケットAWOP-17-08.md:43-54 のApple Silicon Mac上のARM64実機、2利用者、通常起動での隔離・接続・結果返送・解除の確認は後続です。AMD64は生成のみで動作未検証、Windowsは対象外です。

## Follow-up

- requirements/17-second-release.md:346 の更新例を採用済みの `awop update` に統一してください。
- detailed-design/infrastructure/README.md:72 に許可範囲外の模擬ファイルの読み取り拒否を確認する手順を追加してください。
- 担当者による確認記録と後続のARM64実機検証結果は、今回の机上照合と区別して記録してください。
