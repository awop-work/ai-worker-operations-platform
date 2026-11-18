# AWOP-10-35 条件・状態の整理 継続状況

- Worker: `coordinator`
- Attempt: 手動記録／差分・検証Evidenceの確認
- Outcome: `partial`（全体の修正・統合検証は継続中）
- Execution Repository: `spec`（複数Repositoryの引継ぎ記録）
- Updated At: 2026-10-24T04:29:00Z

## 実行結果

指摘された一つの条件式だけでなく、5Repositoryの調査結果から混在する判断と状態の重複を順に修正している。局所テストの成功を全体完了とは扱っていない。

RunnerのCredential復旧では、操作と終了理由を同じ型・判断で決め、RESOLVEの理由を必須化した。queued入力の成立と現在のLifecycle適格性を分け、重複した状態確認と理由fallbackを削除。Coordinatorは実差分、最終5ファイルhash、変更前後58復旧シナリオと144復旧レコードのJSON一致を確認した。既存3Unit suiteは32件成功・skip0。統合Runner検証は別に残る。

ローカル設定では、URLの妥当性、対象DB、Credential成立、設定モードを分離した。最初の実装に残った作り物のhostnameと混在したDB分離条件は差し戻し、実際のport/user/passwordだけを共有比較する形へ再修正。現在の関連9入力hashと実差分を照合し、`npm run local:test`は21件成功・skip0。設定の書込・mode・rollback・Runner URL事前検証は保持した。

Control PlaneのDashboardではWAITINGと待機情報の整合性を一つの不変条件とし、cleanupのTask照合を後続の別guardにした。Coordinatorが準備した分離案と最終ソースのbyte一致、96通りの結果・例外・読取順一致を確認。既存Dashboard Unit suiteは10件成功・skip0、型検査・lint・diffcheck成功。raw cleanupの読取と、正規化後のguardによる読取は区別して検証している。

WebのRequest承認では返信・質問の判断、Plan更新の所有者、操作成功の型を整理済み。残った入れ子の表示判断は再修正を割当中。Coordinatorの隔離コピー上の分離案はproduction/test型検査と既存86件成功・skip0だが、これは適用後の検証結果ではない。

## 変更Path

- Runner: `src/credentials/credential-rotation.ts`、`credential-lifecycle.ts`と既存3Unit test。
- Spec: `scripts/local/setup-local-environment.ts`と既存test。再修正ではtestを保持。
- Control Plane: `src/app/api/projects/dashboard-read/route-serialization.ts`と既存Dashboard Unit test。
- Web: 前回報告のRequest承認・会話・logicと既存test。現在の再修正はcomponentと既存2testだけに限定。

各実行の詳細・最終hash・commandは対応するHost Summaryに保持する。

## Findings

Persistence調査の追加59候補は16修正・43維持、次の59候補は28修正・31維持としてCoordinatorが報告の成立を確認した。提案された修正は未実装であり、レビュー受入から機能完了を推定しない。さらに次の分割範囲を調査中。

Control Planeにはclass構文がなくても、`Object.setPrototypeOf`やprototype method定義によってクラスを再現した実装が多数残っていた。クラス不使用への対応が全体で完了したとはいえない。既存Errorの`instanceof`、constructor呼出し、状態・公開field・transactionの使用を調べ、関数・closureへ置換する残件として管理する。他Repositoryの通常classも構文候補と必要な公開互換性を区別して調査する。構文検出件数だけを不具合件数とはしない。

Jevの評価とCoordinatorの実差分確認は別々に保持する。Runner復旧は構造・動作保持の2条件が閾値を満たすが、検証条件は0.67で正式受入保留。Dashboardも一部条件が閾値未満。ローカル設定についてJevは条件未充足と回答しており、Coordinatorが確認した修正・21件成功から自動的に上書きしていない。具体的なコード不足が確認できない状態で、その評価だけを理由に無関係な修正やテストを追加しない。

## Follow-up

Request表示の再修正とRunner再認証の判断所有者統合を進める。Persistenceの残る調査・各提案の実装、既知の分岐・状態重複、prototypeによるクラス再現の解消を続ける。各Repositoryの統合検証、必須DB・Critical・Native・UI・package確認と正式受入を別途残す。commit、push、公開、deployは行っていない。
