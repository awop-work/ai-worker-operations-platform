# test-case-audit2-cp-validation-and-verifier 実行Summary

- Task: test-case-audit2-cp-validation-and-verifier
- Worker: slot-3
- Attempt: d6913e7a-e985-48a3-975e-dc8281cceea4
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:17:22.122Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定48宣言を調査した。46件は残す、1件は既存ケースへの統合後に削除可、1件は既存ケースと重複するため削除可と判定した。Runner Result受領、Result検証、Snapshot生成はそれぞれ異なる境界として評価した。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short; git cat-file -t e093d39b45979b5e05303a6bb7f6600b8e4b0c6f: HEADは指定コミットと一致し、作業ツリーに変更は表示されなかった。テスト実行やDB操作は行っていない。
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|208|残す|現在のResultが受理され、追跡情報を含む一方Contract本文を含まないprojectionを保存できないと、後続処理または情報保護が壊れる|src/control-server/workflow/task-workflow-production.ts:66、src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:591: 判定済み
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|236|残す|旧ExecutionのResultを保存すると別試行の検証結果を現在の作業に適用し得る|src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:441、tests/integration/awop-04-06-d2-verifier-integration.test.ts:654: 判定済み
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|253|残す|Commandの対象不一致またはValidation項目の不正が受領を通過すると、発行した検証と異なる結果が保存され得る|src/control-server/workflow/validation-result-acceptance/validation-result-acceptance-input.ts:298、src/control-server/workflow/validation-result/validation-result-contract.ts:294: 判定済み
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|290|残す|内部呼び出しにアクセサ付きResultが渡された際、読み取り時の例外や内容が漏れず保存前に拒否される境界を検証する|src/control-server/workflow/validation-result-acceptance/validation-result-acceptance-input.ts:298、tests/unit/awop-04-06-d1-validation-result-gate.test.ts:191: 判定済み
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|304|残す|不正Command、Project範囲外、Result内の不正Commandで受領側の分類が崩れると呼び出し元が原因を区別できない|src/control-server/workflow/validation-result-acceptance/validation-result-acceptance-input.ts:298、src/control-server/runner-transport/task-transport.ts:2760: 判定済み
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|338|残す|必要な検証を欠くRunner Resultが受領・保存されると不完全な検証が後続に渡る|src/control-server/workflow/validation-result-acceptance/validation-result-acceptance-input.ts:298、tests/unit/awop-04-06-d1-validation-result-gate.test.ts:154: 判定済み
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|356|残す|ContractとResultを同時に改変して検証項目を差し替えても発行済みCommandのdigest照合で拒否されなければ、未承認の検証を合格扱いし得る|src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:571、src/control-server/workflow/task-workflow-production-continuation.ts:131: 判定済み
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|381|残す|発行記録がない、または無効化済みのCommandに対するResultを受けると、失効した作業の結果を採用し得る|src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:306、src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:374: 判定済み
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|401|残す|永続Commandの必須メタデータが破損している場合、異常を検出せずResultを保存すると信頼できない発行記録に結び付く|src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:209: 判定済み
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|423|残す|Command IDやOperation IDの欠落・不一致時にExecutionだけで探すと、別の発行操作にResultを結び付け得る|src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:324、src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:374: 判定済み
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|471|残す|永続CommandのRepository、基準Commit、内容識別子、Contract Versionの欠落や不一致を許すと対象を確認できないResultを保存し得る|src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:336、requirements/04-workflow.md:156: 判定済み
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|509|残す|呼び出し元のExecution情報がサーバー読取と食い違う場合に拒否しなければ古い状態を使える|src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:483、src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:543: 判定済み
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|527|残す|同一Resultの再送で重複保存や異なる受領結果が生じると、再送可能な処理が収束しない|src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:654、tests/integration/awop-04-06-d2-verifier-integration.test.ts:654: 判定済み
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|538|残す|呼び出し元が作ったProject Contextを信頼するとサーバー発行のスコープ境界を迂回し得る|src/control-server/workflow/validation-result-acceptance/validation-result-acceptance-input.ts:312、tests/unit/awop-04-06-d2-verifier-integration.test.ts:304: 判定済み
- CASE|tests/unit/awop-04-06-d2-verifier-integration.test.ts|549|残す|実行不能な検証の受領ステータスをUNKNOWNにしつつ詳細分類を保持できないと、失敗理由の識別や後続判定が崩れる|src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:584、src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:591: 判定済み
- CASE|tests/unit/awop-04-06-d0-validation-command-contract.test.ts|74|残す|正常なCommandの対象とContract由来の検証要件が正規化・固定されないと、発行内容の追跡とdigest照合が壊れる|src/control-server/workflow/validation-command/validation-command-contract.ts:483、src/control-server/workflow/task-workflow-production-continuation.ts:131: 判定済み
- CASE|tests/unit/awop-04-06-d0-validation-command-contract.test.ts|98|統合後削除可|digest生成時の不正入力診断が元の検証診断と異なると呼び出し元の失敗分類が変わる。74行の正常digest検査へ、この不正projectIdの比較を移すことが削除条件|tests/unit/awop-04-06-d0-validation-command-contract.test.ts:74、src/control-server/workflow/validation-command/validation-command-contract.ts:134: 判定済み
- CASE|tests/unit/awop-04-06-d0-validation-command-contract.test.ts|103|残す|検証項目の欠落・追加・順序変更を承認済みContractと照合しないと、別のValidationを発行し得る|src/control-server/workflow/validation-command/validation-command-contract.ts:518、requirements/03-request-contract.md:153: 判定済み
- CASE|tests/unit/awop-04-06-d0-validation-command-contract.test.ts|133|残す|Project、Repository、Execution、Contract Versionの所属が食い違うCommandを許すと異なる対象の検証が混ざる|src/control-server/workflow/validation-command/validation-command-contract.ts:483、requirements/04-workflow.md:158: 判定済み
- CASE|tests/unit/awop-04-06-d0-validation-command-contract.test.ts|160|残す|任意フィールド、不正Contract、パスや不正識別子を受け入れるとCommandの閉じた契約や対象識別が崩れる|src/control-server/workflow/validation-command/validation-command-contract.ts:184、src/control-server/workflow/validation-command/validation-command-contract.ts:212: 判定済み
- CASE|tests/unit/awop-04-06-d0-validation-command-contract.test.ts|175|残す|不正Contractまたは内部オブジェクトの読取例外をContract欄の安全な失敗に変換できないと診断が崩れ例外詳細が漏れ得る|src/control-server/workflow/validation-command/validation-command-contract.ts:359、tests/unit/awop-04-06-d0-validation-command-contract.test.ts:160: 判定済み
- CASE|tests/unit/awop-04-06-d0-validation-command-contract.test.ts|195|残す|複数フィールドが不正な入力で固定された最初の診断が変わると、Command発行側のエラー分類が変化する|src/control-server/workflow/validation-command/validation-command-contract.ts:483、src/control-server/workflow/task-workflow-production-input.ts:87: 判定済み
- CASE|tests/unit/awop-04-06-d0-validation-command-contract.test.ts|208|残す|内部のgetterやProxyにより検証時に例外が起きる場合、安全に拒否せず内部詳細を露出し得る|src/control-server/workflow/validation-command/validation-command-contract.ts:154、src/control-server/workflow/validation-command/validation-command-contract.ts:171: 判定済み
- CASE|tests/unit/awop-04-06-d0-validation-command-contract.test.ts|231|残す|例外型のCommand APIが不正入力を返す際、固定メッセージと余分なエラー属性を持たない境界を失うと内部情報の伝播や呼び出し側の扱いが変わる|src/control-server/workflow/validation-command/validation-command-contract.ts:563、tests/unit/awop-04-06-d0-validation-command-contract.test.ts:74: 判定済み
- CASE|tests/unit/awop-04-06-d0-validation-command-contract.test.ts|244|残す|内部配列の長さ変更やアクセサによって検証要件の読み取りが変化すると不完全なCommandや過大な読み取りが生じ得る|src/control-server/workflow/validation-command/validation-command-contract.ts:280、src/control-server/workflow/validation-command/validation-command-contract.ts:398: 判定済み
- CASE|tests/unit/awop-04-06-d0-validation-command-contract.test.ts|259|残す|上限256件の正当なContractを拒否する、または超過を受けると大きな検証要求の可用性か資源制限が壊れる|src/control-server/workflow/validation-command/validation-command-contract.ts:293、tests/unit/awop-04-06-d1-validation-result-gate.test.ts:226: 判定済み
- CASE|tests/unit/awop-04-06-d1-validation-result-gate.test.ts|91|残す|全検証が合格した正常Resultの追跡情報やPASS判定が壊れると正当な検証を後続へ進められない|src/control-server/workflow/validation-result/validation-result-contract.ts:392、src/control-server/workflow/validation-result/validation-result-contract.ts:450: 判定済み
- CASE|tests/unit/awop-04-06-d1-validation-result-gate.test.ts|104|残す|失敗・実行不能・未確認・未実行のいずれかをPASSにすると検証不足の変更がSnapshotへ進み得る|src/control-server/workflow/validation-result/validation-result-contract.ts:337、requirements/04-workflow.md:150: 判定済み
- CASE|tests/unit/awop-04-06-d1-validation-result-gate.test.ts|117|残す|複数の非合格状態を集約する優先順位が壊れると、保存・表示される失敗分類が変わる|src/control-server/workflow/validation-result/validation-result-contract.ts:337、src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:591: 判定済み
- CASE|tests/unit/awop-04-06-d1-validation-result-gate.test.ts|131|残す|durationMsとelapsedMsの互換入力や不一致検出が壊れると正当なResultを拒否するか矛盾した実行時間を保存する|src/control-server/workflow/validation-result/validation-result-contract.ts:209、src/control-server/workflow/validation-result/validation-result-contract.ts:312: 判定済み
- CASE|tests/unit/awop-04-06-d1-validation-result-gate.test.ts|154|残す|必須項目欠落や失敗項目と明示PASSの矛盾を許すと、不完全な結果を合格と扱い得る|src/control-server/workflow/validation-result/validation-result-contract.ts:331、src/control-server/workflow/validation-result/validation-result-contract.ts:450: 判定済み
- CASE|tests/unit/awop-04-06-d1-validation-result-gate.test.ts|163|残す|Resultのsummaryにログ、秘密値、ローカル絶対Pathを許すと保存projectionへ機微情報が流れ得る|src/control-server/workflow/validation-result/validation-result-contract.ts:190、src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:591: 判定済み
- CASE|tests/unit/awop-04-06-d1-validation-result-gate.test.ts|172|残す|再送識別子が欠落または別名同士で矛盾すると同一Resultの照合が曖昧になる|src/control-server/workflow/validation-result/validation-result-contract.ts:267、tests/unit/awop-04-06-d2-verifier-integration.test.ts:527: 判定済み
- CASE|tests/unit/awop-04-06-d1-validation-result-gate.test.ts|179|残す|不正な内包CommandやContract Versionを別のResultエラーで隠すと原因分類と対象の検証が崩れる|src/control-server/workflow/validation-result/validation-result-contract.ts:366、src/control-server/workflow/validation-result/validation-result-contract.ts:392: 判定済み
- CASE|tests/unit/awop-04-06-d1-validation-result-gate.test.ts|191|残す|内部のgetterや失効Proxyで検証が例外漏出する、または拒否時に入力由来の秘密が例外へ含まれると安全な受領が壊れる|src/control-server/workflow/validation-result/validation-result-contract.ts:150、src/control-server/workflow/validation-result/validation-result-contract.ts:499、tests/unit/awop-04-06-d2-verifier-integration.test.ts:290: 判定済み
- CASE|tests/unit/awop-04-06-d1-validation-result-gate.test.ts|211|残す|内部Result配列の長さ変更やアクセサをそのまま評価すると検証項目の読み取りが不安定になり得る|src/control-server/workflow/validation-result/validation-result-contract.ts:227、src/control-server/workflow/validation-result/validation-result-contract.ts:294: 判定済み
- CASE|tests/unit/awop-04-06-d1-validation-result-gate.test.ts|226|残す|256件の正当なCommandに対応するResultを受け取れない、または超過を許すと大規模な検証の可用性か上限が壊れる|src/control-server/workflow/validation-result/validation-result-contract.ts:227、tests/unit/awop-04-06-d0-validation-command-contract.test.ts:259: 判定済み
- CASE|tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts|258|残す|失敗・異なるResult ID・Project・Execution・対象や別Evaluatorの受領証をSnapshotへ結び付けると、受理された検証と異なる証拠を採用し得る|src/control-server/workflow/verification-snapshot/verification-snapshot-acceptance.ts:242、src/control-server/workflow/task-workflow-production-continuation.ts:523: 判定済み
- CASE|tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts|337|残す|合格したValidation、Evaluator、Verified Impactの参照が同じ不変Snapshotへ結び付かないと検証対象の追跡が壊れる|src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:928、requirements/04-workflow.md:156: 判定済み
- CASE|tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts|355|残す|ValidationのCommand・項目やEvaluatorの入力・判定が欠落したResultをPASSに補完すると、不完全な証拠でSnapshotを有効化し得る|src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:487、src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:519: 判定済み
- CASE|tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts|401|残す|完全なVerified Impactを受ける経路で参照以外の状態やContract本文をSnapshotに保持すると不要な内容が保存され得る|src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:563、src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:945: 判定済み
- CASE|tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts|441|残す|生成済みの信頼された不変bindingを再入力する経路が壊れると、同じbindingの再利用が失敗する|src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:787、src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:928: 判定済み
- CASE|tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts|449|残す|参照だけをコピーした偽Resultや受領証のないbindingでSnapshotを書けると、サーバーが受理していない合格証拠を使える|src/control-server/workflow/verification-snapshot/verification-snapshot-acceptance.ts:242、src/control-server/persistence/verification-snapshot-repository.ts:888: 判定済み
- CASE|tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts|489|削除可|Evaluatorのinput欠落による拒否は355行の同じ入力変更、同じbinding関数、同じエラーメッセージで既に検証される。355行の該当検証を保持することが条件|tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts:379、tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts:489: 判定済み
- CASE|tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts|505|残す|不合格Validation、別Execution、異なる対象のEvaluatorを受けると検証していない変更のSnapshotを有効化し得る|src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:487、src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:869: 判定済み
- CASE|tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts|535|残す|Task Impact ID欠落を許すと参照先が特定できず、他方でImpact側base commit省略を一律拒否するとMap所有の基準Commitを使う正当な経路が壊れる|src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:563、tests/integration/awop-04-06-d2-verifier-integration.test.ts:911: 判定済み
- CASE|tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts|556|残す|別TaskのImpactまたは未検証phaseをSnapshotへ結び付けると検証済み影響範囲の証拠が誤る|src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:563、src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:869、requirements/04-workflow.md:156: 判定済み
- CASE|tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts|577|残す|Projectを越えた読取や同一Snapshot IDへの異なる参照の再送を許すと、他Projectへの情報露出や不変の検証記録の置換が起き得る|src/control-server/persistence/verification-snapshot-repository.ts:888、tests/integration/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts:244: 判定済み

## Findings

- 報告（未検証）: 観察: Commandの検証・digest生成、Runner Resultの受領、Snapshot受理はそれぞれ本番の別の呼び出し点を持つ。単体のResult検証だけでは、永続Commandとの照合や保存前拒否を代替できない。
- 報告（未検証）: 観察: Snapshotの489行は、355行のEvaluator input欠落ケースと入力・拒否結果が重複する。一方、受領証の照合や偽造bindingの拒否は別の境界である。
- 報告（未検証）: 提案: 98行を削除する場合は、74行へ不正projectIdに対するdigest結果と元の検証診断の一致を移す。489行の削除では355行のEvaluator input欠落検証を保持する。
- 報告（未検証）: 未解決事項: この調査は静的な照合であり、テスト実行、実DBでの競合、CI実行結果は検証していない。

## Follow-up

- なし
