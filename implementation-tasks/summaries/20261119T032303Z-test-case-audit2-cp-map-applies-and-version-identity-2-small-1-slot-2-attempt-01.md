# test-case-audit2-cp-map-applies-and-version-identity-2-small-1 実行Summary

- Task: test-case-audit2-cp-map-applies-and-version-identity-2-small-1
- Worker: slot-2
- Attempt: a291619e-d10f-459b-8096-a956e2aa9042
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:23:03.369Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の23宣言を読み取り専用で判定した。Mapの版、Bindingの失効、再試行およびDraft生成に関する製品経路と近接テストを照合した。テストは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-08-03-change-set-draft.test.ts|72|残す|Analyzerの変更提案をDraftへ変換するとき、Node・Edgeや基準版、未確認事項を落とすと変更案が欠落または誤った基準に結び付く。|src/control-server/analysis/change-set-draft.ts:650; ../ai-worker-operations-platform/requirements/08-maps.md:66; tests/unit/awop-08-03-change-set-draft.test.ts:80: 仕様、生成処理、assertionを照合した。
- CASE|tests/unit/awop-08-03-change-set-draft.test.ts|128|統合後削除可|同じ入力で読取不能ファイルと親Edge、未確認事項を72行のケースも確認する。ただし72行はNodeのentryKind・mode・objectIdを確認しないため、これらのassertionを72行のケースへ移してから削除する。|tests/unit/awop-08-03-change-set-draft.test.ts:88; tests/unit/awop-08-03-change-set-draft.test.ts:134; tests/unit/awop-08-03-change-set-draft.test.ts:148: 近接ケースを比較した。
- CASE|tests/unit/awop-08-03-change-set-draft.test.ts|165|残す|単一オブジェクト形式はSupervisor Impact変換から呼ばれ、入力形式が壊れるとDraftを生成できない。凍結確認もこのケースに含まれる。|src/control-server/analysis/change-set-draft.ts:546; src/control-server/analysis/change-set-draft.ts:719; tests/unit/awop-08-03-change-set-draft.test.ts:166: 呼出元とassertionを照合した。
- CASE|tests/unit/awop-08-03-change-set-draft.test.ts|179|残す|相対範囲外のAnalyzer pathを受け付けると不正なMap参照が作られ、エラーへ値を出すと入力が漏れる。|tests/unit/awop-08-03-change-set-draft.test.ts:179; src/control-server/analysis/change-set-draft.ts:650; ../ai-worker-operations-platform/requirements/08-maps.md:78: 不正入力と要求される相対Pathの境界を照合した。
- CASE|tests/unit/awop-08-03-change-set-draft.test.ts|206|残す|不正なTask Impact契約や余分なworkflow入力を受け付けると、検証されていない影響情報が後続へ渡る。2つの入口を確認している。|tests/unit/awop-08-03-change-set-draft.test.ts:206; src/control-server/analysis/task-impact.ts; src/control-server/analysis/task-impact-workflow.ts; ../ai-worker-operations-platform/requirements/08-maps.md:196: テスト本体と対象入口を確認した。
- CASE|tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts|21|残す|永続化済みBindingの通常・claimed状態とnull基準版の読み戻しが壊れると、分析再開や基準版の照合ができない。|src/control-server/persistence/analysis-binding-repository-mapping.ts:160; src/control-server/persistence/analysis-binding-repository-store.ts:224; tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts:21: 保存行の変換と利用箇所を照合した。
- CASE|tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts|37|残す|保存行のProject、主体、基準版とdigestの整合性が壊れた場合に受理すると、別主体または不整合な基準で後続処理する。型違いなど一部は不正なDB行を模した防御確認である。|src/control-server/persistence/analysis-binding-repository-mapping.ts:160; src/control-server/persistence/analysis-binding-repository-store.ts:224; tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts:37: 不正保存行と呼出経路を照合した。
- CASE|tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts|52|残す|不正な日時や状態とclaimedAtの組合せを受け入れると、期限・状態判定が誤る。文字列日時などはDB取得結果を模した異常入力であり通常のPrisma行ではない。|tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts:52; src/control-server/persistence/analysis-binding-repository-snapshot.ts:232; src/control-server/persistence/analysis-binding-repository-snapshot.ts:325: 異常入力と期限・状態判定を照合した。
- CASE|tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts|65|削除可|Proxyのgetter観測順と短絡順のみを固定するケースで、製品経路のPrisma取得行はこのProxyではない。拒否結果そのものは同ファイル37、52行で確認する。|tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts:65; tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts:37; tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts:52: 通常行の拒否確認とProxy固有の観測を比較した。
- CASE|tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts|46|残す|Taskと基準Map版の有無に応じたSnapshot取得が壊れると初回分析や再解析が正しい基準版を保持できない。query順のassertionは実装詳細だが、正しい版の採用確認が含まれる。|src/control-server/persistence/analysis-binding-repository-snapshot.ts:644; tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:46; tests/integration/baseline-analysis-api/taskless-baseline-confirm.integration.test.ts:855: Snapshot生成と実DB系の近接ケースを照合した。
- CASE|tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts|59|残す|Repository、Runner、Membershipなどの失効やMap版不一致を検出できなければ、権限や基準が変化した分析を継続できる。Map版の個別フィールド確認は125行にもあるが、主体とエラー分類も含む。|src/control-server/persistence/analysis-binding-repository-snapshot.ts:165; src/control-server/persistence/analysis-binding-repository-snapshot.ts:187; tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:59: 主体失効とMap版の確認を照合した。
- CASE|tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts|76|残す|失効・期限切れBindingや異なる操作者がDraft読取・委譲を続けると権限境界が破れる。委譲成功時の条件付き書込みも確認する。|src/control-server/persistence/analysis-binding-repository-snapshot.ts:232; src/control-server/persistence/analysis-binding-repository-snapshot.ts:325; tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:76: 状態、期限、操作者と書込み経路を照合した。
- CASE|tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts|89|削除可|委譲再試行と条件付き失効の両順序は実DBの競合テストが同じ結果を確認し、片方の更新を停止して他方を競合させるため、この逐次mockより強い。|tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:89; tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts:501; tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts:522: 代替の実DB競合テストの両順序と結果を照合した。
- CASE|tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts|117,144|削除可|Proxy getterの停止順のみを観測する。通常のPrisma行に同じ副作用はなく、不一致自体の拒否は59行と125行で確認する。|tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:117; tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:144; tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:59; tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:125: Proxy固有の観測と通常の拒否ケースを比較した。
- CASE|tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts|125|残す|取得したMap版のRepository、種別、状態、Commit、digestまたは版番号がBindingや現在状態と異なると、誤った基準からDraftを作成し得る。一部のID不一致はquery条件上通常取得されない異常行だが、現実に変化するCommit・版・digestの確認も含む。|src/control-server/persistence/analysis-binding-repository-snapshot.ts:187; src/control-server/persistence/analysis-binding-repository-snapshot.ts:661; tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:125; ../ai-worker-operations-platform/requirements/08-maps.md:76: 発行時とDraft時の版照合を確認した。
- CASE|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts|52|統合後削除可|不正なrepository設定は初期化時に拒否する必要があるが、Proxyによるプロパティ読取順は製品動作ではない。null client、無効なfactory・clock・TTLの拒否assertionを設定境界のケースに残したうえで削除する。|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:52; tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:58: 設定の拒否とProxy固有の順序を分離した。
- CASE|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts|72|残す|実際のPrisma競合を再試行せず、または別の例外を競合と誤分類すると、Binding発行の可用性やエラー分類が変わる。Baseline Draftの近接テストは別repositoryの例外経路である。|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:72; src/control-server/persistence/analysis-binding-repository-store.ts:342; tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2896: Binding側の競合分類と近接するDraft側のケースを比較した。
- CASE|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts|89|残す|注入されたclockやID factoryの例外をDB競合として再試行すると、実際の障害を競合として誤報する。別repositoryのfactoryテストはこの発行経路の代替ではない。|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:89; tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2922; src/control-server/persistence/analysis-binding-repository-store.ts:224: 注入元と別repositoryの近接ケースを比較した。
- CASE|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts|99|残す|claimed Bindingの再発行でRepository、Runner、Taskまたは操作者が食い違うと、別の主体のDraft lifecycleを返すおそれがある。|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:99; src/control-server/persistence/analysis-binding-repository-store.ts:80; src/control-server/persistence/analysis-binding-repository-store.ts:224: claimed再利用と主体照合を確認した。
- CASE|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts|111|残す|不正な保存版番号のBindingを発行時に処理すると、後続の条件付き更新や再利用を誤る。これは不正DB行を模した防御確認である。|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:111; src/control-server/persistence/analysis-binding-repository-store.ts:224; src/control-server/persistence/analysis-binding-repository-snapshot.ts:244: 異常保存行と条件付き更新を照合した。
- CASE|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts|117|残す|ACTIVE Binding再利用前に現在のCommit等を再確認しないと、Repository更新後も古い基準の分析を返す。claimed Bindingは既存Draftのため扱いが異なる。|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:117; src/control-server/persistence/analysis-binding-repository-store.ts:98; src/control-server/persistence/analysis-binding-repository-store.ts:224: ACTIVEとCLAIMEDの再利用経路を比較した。
- CASE|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts|127|残す|失敗報告の主体やRestore Generationが異なる場合に失効を書き込むと、別のBindingや復元後の状態を古い結果で変更し得る。正常なFAILED報告での条件付き失効も確認する。|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:127; tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:144; ../ai-worker-operations-platform/requirements/10-deployment-and-quality.md:109: 不一致時の無書込みと正常報告時の失効を確認した。

## Findings

- 報告（未検証）: 削除可はProxyの読取順のみを固定する3宣言と、両順序を実DB競合テストが確認する逐次mockの1宣言。
- 報告（未検証）: 2宣言は残すべきassertionを指定先へ移した後に削除できる。
- 報告（未検証）: 検証はソースとテストの静的照合であり、実DBを含むテストは実行していない。

## Follow-up

- なし
