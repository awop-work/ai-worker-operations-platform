# test-case-audit2-cp-map-initial-analysis-transport-1 実行Summary

- Task: test-case-audit2-cp-map-initial-analysis-transport-1
- Worker: slot-3
- Attempt: add93aac-35d6-4b41-ab80-479a03701d3d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:02:03.945Z

## 実行結果

固定リビジョン e093d39b45979b5e05303a6bb7f6600b8e4b0c6f で指定された35宣言をそれぞれ判定した。33件は残す、2件は削除可否を未判定とした。テストは実行していない。現行の自動開始要件と従来の明示開始要件には記述の不一致があり、後者を現行入口の根拠とはしていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定リビジョンと一致。読み取り専用調査のみを実施。
- CASE|tests/baseline-analysis-api/baseline-draft-lifecycle.test.ts|65|残す|認可で得たProject Contextと監査イベント側の同一ProjectのContextが別インスタンスの場合、正規化に失敗するとDraft提出と監査の接続が壊れる|src/control-server/analysis/baseline-draft-lifecycle.ts:128、src/control-server/analysis/baseline-draft-lifecycle.ts:256、tests/integration/baseline-analysis-api/production-flow.integration.test.ts:606: 結合テストは提出成功を確認するが、異なるContextインスタンスの正規化条件を明示していない。
- CASE|tests/baseline-analysis-api/baseline-draft-lifecycle.test.ts|110|残す|別Projectの監査イベントが提出に混入すると監査のProject境界が壊れる|src/control-server/analysis/baseline-draft-lifecycle.ts:128、src/control-server/analysis/baseline-draft-lifecycle.ts:256: リポジトリ呼出し前の拒否を検証する。
- CASE|tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts|198|残す|委譲時にtasklessコマンドまたはスコープが誤って組み立てられるとRunnerが初期解析を受け取れない|src/control-server/runner/initial-analysis-runner-transport.ts:258、tests/integration/baseline-analysis-api/production-flow.integration.test.ts:544: 近い実DB経路は永続claimからの送信を扱い、このadapterの送信契約全体の代替とは確認できない。
- CASE|tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts|229|残す|Draft再送、グラフ付き結果または旧形式の受信で重複保存や監査重複が起きると結果と履歴が不整合になる|src/control-server/runner/initial-analysis-runner-draft-ingress.ts:278、tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:306、tests/integration/baseline-analysis-api/production-flow.integration.test.ts:544: 単一宣言が複数形式を実行する。実DBの正常経路は再送と形式差を網羅しない。
- CASE|tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts|332|残す|古いRunner SessionからDraftが届いたとき受理すると失効済み実行の結果を保存する|src/control-server/runner/initial-analysis-production-transport.ts:80、tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:371: 旧Sessionの受信拒否と保存前の停止を確認する。
- CASE|tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts|378|残す|完了または安全停止の結果を誤分類するとBindingが残存し、失敗進捗や再実行制御が不正になる|tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:443、tests/integration/initial-analysis-progress.test.ts:131: 進捗結合テストは安全停止の永続化を扱うが、このテストは結果種別ごとの振り分けも検証する。
- CASE|tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts|450|残す|未知フィールドを含むDraftを受理すると外部入力の契約外データが保存境界に到達する|src/control-server/runner/initial-analysis-runner-draft-ingress.ts:161、tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:472: 入力拒否に加えてDB相当の読み書き前に停止することを確認する。
- CASE|tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts|477|残す|不正スコープ、同時再送、競合または永続化失敗を取り違えると他Repositoryへの保存や誤った再送応答が起きる|src/control-server/runner/initial-analysis-runner-draft-ingress.ts:230、src/control-server/runner/initial-analysis-runner-draft-ingress.ts:278、tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:496: 正常保存の結合テストでは競合時の再読込と失敗分類を代替できない。
- CASE|tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts|552|残す|送信の不確実な失敗を安全停止と誤認すると別Runnerへの重複実行につながる|src/control-server/analysis/initial-analysis.ts:815、tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:561、tests/unit/automatic-initial-analysis.test.ts:104: worker側の再実行抑止と、transport側の送信結果分類は異なる境界である。
- CASE|tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts|569|残す|接続や永続claimが一致しないRunnerに委譲すると古いSessionや別Runnerが解析を実行し得る|src/control-server/runner/initial-analysis-production-transport.ts:80、src/control-server/runner/initial-analysis-production-transport.ts:118、tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:578: 一致時と拒否時のtransport判定を検証する。
- CASE|tests/baseline-analysis-api/production-dependencies.test.ts|33|残す|解析routeの認証・認可・実行・origin依存が不正な構成で処理を続けると認可境界や可用性が壊れる|tests/baseline-analysis-api/production-dependencies.test.ts:33、tests/integration/baseline-analysis-api/production-composition.integration.test.ts:55: 未設定全体の503に加え、個別の不正依存を確認する。
- CASE|tests/baseline-analysis-api/production-dependencies.test.ts|46|残す|解析routeの依存検証中にaccessorを実行すると検証時に予期しないコードが実行され得る|tests/baseline-analysis-api/production-dependencies.test.ts:46、tests/baseline-analysis-api/production-dependencies.test.ts:33: 不正依存の値だけを試す33行のケースではgetterの非実行を検証しない。
- CASE|tests/baseline-analysis-api/production-dependencies.test.ts|55|残す|Draft routeの認証・認可・保存・origin・時計依存が不正な構成で処理を続けると操作や監査が失敗する|src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts:745、tests/baseline-analysis-api/production-dependencies.test.ts:55: 各依存の不正値を個別に検証する。
- CASE|tests/baseline-analysis-api/production-dependencies.test.ts|67|未判定|repositoryとlifecycleが同時に存在する構成での選択が変わるとDraft操作の実装先が変わる一方、正確なプロパティ読取回数は製品上の必要性が未確認|src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts:745、tests/baseline-analysis-api/production-dependencies.test.ts:67: 本番で両依存が同時に渡る構成と優先順位の必要性をさらに照合する必要がある。読取回数のassertionだけを根拠に残すとは判断しない。
- CASE|tests/baseline-analysis-api/taskless-correlation.test.ts|26|残す|初期解析をTaskに誤って関連付けたりProject以外のスコープを委譲したりすると結果が対象Repositoryに結び付かない|src/control-server/analysis/initial-analysis.ts:924、tests/baseline-analysis-api/taskless-correlation.test.ts:100、tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts:291: 実DBテストは永続相関を扱い、このケースは認可入力と委譲入力を確認する。
- CASE|tests/baseline-analysis-api/taskless-correlation.test.ts|119|残す|Project Scope認可がRunner IDを直接返さない場合に本人Runnerを導出できないと正規の初期解析が開始できない|src/control-server/analysis/initial-analysis.ts:513、tests/baseline-analysis-api/taskless-correlation.test.ts:155: 認可結果のUSER principalと認証済みRunnerからBindingを作る経路を検証する。
- CASE|tests/baseline-analysis-api/taskless-correlation.test.ts|165|残す|要求Runnerと認証済みRunnerが異なる場合に発行を許すと別Runnerに解析を委譲できる|src/control-server/analysis/initial-analysis.ts:528、tests/baseline-analysis-api/taskless-correlation.test.ts:200: Binding発行前の拒否を確認する。
- CASE|tests/baseline-analysis-api/taskless-correlation.test.ts|300|未判定|複数インスタンスから同一Bindingを再送する場合、Runner側の重複防止が壊れると二重解析が起きる|tests/baseline-analysis-api/taskless-correlation.test.ts:300、src/control-server/persistence/analysis-binding-repository-store.ts:342、tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts:291: このテストの重複排除は偽Runner内のSetによるもので実Runnerの保証を検証しない。削除判断には、現行の永続claimでこの再送経路が到達可能か、また同一Bindingの引渡しをどのテストが保証するかの追加照合が必要。実Runnerは許可された読取範囲外。
- CASE|tests/baseline-analysis-api/taskless-correlation.test.ts|329|残す|既にDraftがあるBindingの再要求時にRunnerへ再委譲すると重複解析が起きる|src/control-server/analysis/initial-analysis.ts:1018、tests/baseline-analysis-api/taskless-correlation.test.ts:348、tests/integration/baseline-analysis-api/production-flow.integration.test.ts:635: 本番フローにも再開確認があるが、このケースはclaimed状態から委譲しない分岐を独立して確認する。
- CASE|tests/baseline-analysis-api/taskless-correlation.test.ts|367|残す|複数の同時要求で委譲が未確定のままSTARTEDを返すと失敗した解析を開始済みと誤認する|tests/baseline-analysis-api/taskless-correlation.test.ts:420、src/control-server/analysis/initial-analysis.ts:825: 並行要求の未確定状態と共有失敗の応答を確認する。永続claimのDB競合とは異なる。
- CASE|tests/integration/automatic-initial-analysis.test.ts|26|残す|Repository登録後に権限・Runner・接続条件が不足または回復する場合、予約の喪失や無許可実行、重複実行が起きる|requirements/09-interface-and-artifacts.md:87、tests/integration/automatic-initial-analysis.test.ts:113、tests/integration/automatic-initial-analysis.test.ts:142、tests/integration/automatic-initial-analysis.test.ts:170: 現行の自動入口からPostgreSQLの予約と実行条件を通す。requirementsのパスはspecリポジトリ内。
- CASE|tests/integration/baseline-analysis-api/production-composition.integration.test.ts|55|残す|process所有の依存が未設定の場合にrouteが処理を続けると認証・保存依存なしで動作し得る|tests/integration/baseline-analysis-api/production-composition.integration.test.ts:55、tests/baseline-analysis-api/production-dependencies.test.ts:33: 解析とDraftの実routeが未構成で503を返すことを確認する。
- CASE|tests/integration/baseline-analysis-api/production-composition.integration.test.ts|74|残す|runtime ownerを起動してもroute bridgeへ依存が公開されなければ本番routeは利用できない|tests/integration/baseline-analysis-api/production-composition.integration.test.ts:74、tests/integration/baseline-analysis-api/production-flow.integration.test.ts:494: production-flowはownerから依存を直接取得するため、register経由の公開を代替しない。
- CASE|tests/integration/baseline-analysis-api/production-flow.integration.test.ts|258|残す|既存の明示解析routeからRunnerへの受渡し、Draft保存・読取・提出・再開が切れると解析結果を利用できない|tests/integration/baseline-analysis-api/production-flow.integration.test.ts:494、tests/integration/baseline-analysis-api/production-flow.integration.test.ts:544、tests/integration/baseline-analysis-api/production-flow.integration.test.ts:606: 現行の自動開始そのものを検証するテストではない。明示routeと本番transportの接続、CSRF、Session更新を含むため自動入口テストとは異なる。
- CASE|tests/integration/baseline-analysis-api/taskless-baseline-confirm.integration.test.ts|178|残す|taskless Draftの確定や複数RepositoryのMap更新が失敗・競合時に部分適用されると未確定Evidenceが公開される|requirements/08-maps.md:142、tests/integration/baseline-analysis-api/taskless-baseline-confirm.integration.test.ts:780、tests/integration/baseline-analysis-api/taskless-baseline-confirm.integration.test.ts:814: 確定、Evidence、他RepositoryのMap保持を実DBで照合する。requirementsのパスはspecリポジトリ内。
- CASE|tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts|118|残す|複数インスタンスの再受付やclaim競合でBindingが重複または誤失効すると二重実行や結果喪失につながる|src/control-server/persistence/analysis-binding-repository-store.ts:342、tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts:291、tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts:550: 実DBで相関再利用、claimとDraft作成の競合を検証する。
- CASE|tests/integration/initial-analysis-progress.test.ts|17|残す|進捗の再送・順序逆転・同時更新や権限失効を誤処理すると古い進捗が表示され、失効Runnerの更新を受け入れる|requirements/09-interface-and-artifacts.md:97、src/control-server/runner/initial-analysis-progress.ts:94、tests/integration/initial-analysis-progress.test.ts:90: 実DBの更新競合、終端と認可失効を含む。requirementsのパスはspecリポジトリ内。
- CASE|tests/integration/initial-analysis-progress.test.ts|131|残す|実際のSAFE_STOPPED受信後に失敗進捗が消える、または失効後更新が許されるとBrowserに誤状態が表示される|tests/integration/initial-analysis-progress.test.ts:131、src/control-server/persistence/project-dashboard-read-model-map-mapping.ts:291: 親ケースの直接送信に加え、実際の安全停止受信とBrowser再読込を検証する子ケース。
- CASE|tests/unit/automatic-initial-analysis.test.ts|65|残す|登録後に許可されたRunnerが準備完了した際に予約が開始されない、または重複開始される|requirements/09-interface-and-artifacts.md:87、src/control-server/analysis/automatic-initial-analysis.ts:186、tests/unit/automatic-initial-analysis.test.ts:65: 実DBの登録シナリオに近いが、準備状態の変化と反復pollのworker分岐を検証する。
- CASE|tests/unit/automatic-initial-analysis.test.ts|83|残す|Runnerオフラインまたは要求者の権限失効時に予約を捨てる、あるいは解析を開始すると復旧不能または無権限実行になる|requirements/09-interface-and-artifacts.md:87、src/control-server/analysis/automatic-initial-analysis.ts:89、tests/unit/automatic-initial-analysis.test.ts:83: 保留と非開始を両条件で確認する。
- CASE|tests/unit/automatic-initial-analysis.test.ts|92|残す|pollが重なった場合に同一workerで二重dispatchする、または確定Mapを再解析する|src/control-server/analysis/automatic-initial-analysis.ts:197、tests/unit/automatic-initial-analysis.test.ts:92: 同一プロセスの重複pollと既存Mapを検証し、DB上の複数インスタンス競合とは条件が異なる。
- CASE|tests/unit/automatic-initial-analysis.test.ts|104|残す|委譲結果が不確定な場合に別Runnerへ再送すると同じRepositoryの解析が二重実行される|requirements/09-interface-and-artifacts.md:87、src/control-server/analysis/initial-analysis.ts:856、tests/unit/automatic-initial-analysis.test.ts:104: 不確実状態の次pollで再送しないことを確認する。
- CASE|tests/unit/automatic-initial-analysis.test.ts|116|残す|最初の候補Runnerが不許可または利用不可の場合に後続候補を探索しないと、実行可能な解析が待機し続ける|src/control-server/analysis/automatic-initial-analysis.ts:89、tests/unit/automatic-initial-analysis.test.ts:116: 候補選択の継続を検証する。
- CASE|tests/unit/automatic-initial-analysis.test.ts|128|残す|偽の失敗または委譲完了の保存失敗を確実な停止と扱うと、実行中かもしれない解析が再送される|src/control-server/analysis/initial-analysis.ts:856、src/control-server/persistence/analysis-binding-repository-store.ts:407、tests/unit/automatic-initial-analysis.test.ts:128: 不確実なclaimを保持し、次pollで再送しないことを確認する。
- CASE|tests/unit/automatic-initial-analysis.test.ts|140|残す|確実な安全停止後も永続claimを実行中のまま残すと予約が不要に停止する|src/control-server/analysis/initial-analysis.ts:859、tests/unit/automatic-initial-analysis.test.ts:140、tests/unit/automatic-initial-analysis.test.ts:128: 不確実な失敗とは異なり、安全停止時のclaim失効を確認する。

## Findings

- 報告（未検証）: specのrequirements/08-maps.md:136は登録後の明示開始を記述する一方、requirements/09-interface-and-artifacts.md:87は登録時の永続予約と条件成立後の自動開始を記述する。実装と自動入口の結合テストは後者に対応するため、両文書の仕様上の整合は未解決。
- 報告（未検証）: tests/baseline-analysis-api/taskless-correlation.test.ts:300は、偽RunnerのSetによる重複排除を実Runnerの保証として証明しない。削除可能性は現行claim経路との追加照合が必要。
- 報告（未検証）: テスト実行、DB操作、外部接続、ファイル変更は行っていない。

## Follow-up

- production-dependencies.test.ts:67について、本番compositionでrepositoryとlifecycleが同時に存在する場合の優先順位と利用側の必要性を照合する。
- taskless-correlation.test.ts:300について、許可された範囲で現行の永続claimから再送可能性と同一Bindingの引渡しを確認する。実Runner側の保証確認が必要なら、別途そのリポジトリの読取範囲を指定する。
