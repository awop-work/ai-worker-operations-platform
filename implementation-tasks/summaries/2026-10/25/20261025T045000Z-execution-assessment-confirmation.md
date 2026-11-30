# 実行前の限定確認手順とリファクタリング再開

ユーザーが承認した限定確認手順を共通CLIに追加し、AWOPだけで有効にした。正常な低確信度回答のうち、分割案のSOUND、リスク区分、範囲のCLEAR、実行準備のREADYに限り、Coordinatorの具体的な確認を別記録として保存できる。元のJev回答・確信度・閾値は保持する。否定・不明回答、通信等の障害、担当Repository／Role、coverage、成果物の受入には適用しない。

確認はsession、task、revision、評価ID、入力hash、段階・評価軸・対象に結び付ける。改訂・retry・該当再評価・前提変更等で無効になる。リスクは元の区分より下げられず、実効リスクに基づいて推論強度を再評価する。権限、依存、範囲競合、Task状態等の既存チェックは維持した。

## 共通基盤の変更と検証

共通基盤の既存未Commit差分32ファイルを基準に一時コピーで実装・検証し、同一性を確認して今回分だけを反映した。変更対象はREADME、Coordinator手順、assessment／CLI／config／host／routingの接続、新しいexecution_confirmation規則、対応テスト。既存のhostへ確認処理全体を追記せず、規則と記録を182行の実装Moduleに置いた。中継exportファイルやClassは追加していない。今回の接続と旧経路を確認し、既存coverage／effort確認を維持した。

- オフラインの全テスト：147件成功、失敗0。専用実端末を必要とする既存テスト1件は未実行。
- 新規10テスト：肯定回答の適用、元記録保持、リスク引上げと古い推論強度の失効、CLIのCoordinator制限、無効化、否定・不明・障害拒否、改訂／再評価／retry、依存・競合・権限・状態の維持を確認。
- Clippyの全target検査：警告をエラー扱いにして成功。実際のCLI buildと差分検査も成功。
- 模擬HTTPのlocalhost bindはsandboxで拒否されたため、承認されたローカル実行で再検証した。実外部APIでのテストは行っていない。

稼働中Helperは旧入力再構成ロジックを保持していたため、リスク確認の利用には更新が必要と判明した。ユーザーから追加承認を得てHelperだけを更新した。session ID、Coordinator、子ターミナル、Task・評価履歴を保持し、Protocol version 2を維持した。認証情報の値は取得・出力していない。他Project、サービス利用許可、評価閾値は変更していない。

## 製品側の再開

Artifactの同一COMMITTED更新payloadは、以前の記録にあった3か所ではなく、補償処理を含む4か所と確認した。現在のSource版、実行順・Date生成の比較を根拠に範囲と実行準備を確認し、既存owner内の共通化を割り当てた。通常／復旧処理の予約状態判定も、実際の依存graphと閉じた状態表を根拠に分割案と範囲を確認して割り当てた。両方とも実装・検証報告の確認はこれからで、受入済みではない。

Runnerの残存fixture／test class調査は、前回不足したfactory経由の利用箇所を補った改訂2を受け入れた。Coordinatorも51ファイルを再hashし、25対象ファイルの61宣言をASTで照合した。18組の修正案は調査成果であり、変換済み件数ではない。次は4つのscanner unit suiteにあるキュー用class7件を対象にする。

全体のリファクタリングは未完了。残るconstructor／prototype模倣、判断の重複、fixtureのclass、最終SourceでのDB・Runner Integration／native／未署名配布等の検証を継続する。成果物の正式受入条件は今回の確認手順では緩和していない。Commit、Push、PR、公開、Deployは行っていない。
