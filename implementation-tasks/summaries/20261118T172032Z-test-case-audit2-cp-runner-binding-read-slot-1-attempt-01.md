# test-case-audit2-cp-runner-binding-read 実行Summary

- Task: test-case-audit2-cp-runner-binding-read
- Worker: slot-1
- Attempt: 25c622a0-9717-464e-b746-c00d4e92cb88
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-18T17:20:32.725Z

## 実行結果

固定HEAD e093d39b45979b5e05303a6bb7f6600b8e4b0c6f で指定36宣言を静的に照合した。残す25件、削除可1件、未判定10件。未判定は主に内部依存の異常な戻り値や可変オブジェクトが本番経路で発生する根拠、または削除に必要な代替の照合が不足する。テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|202|未判定|readiness中に取得済みBindingオブジェクトが変更されると未認可のBindingを発行し得るが、本番read portが同一オブジェクトを変更する経路は未確認。|src/control-server/analysis/initial-analysis.ts:956、src/control-server/analysis/initial-analysis.ts:989: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|223|残す|発行結果が認可済みRepository Runner Bindingと異なると、別Bindingへの委任を防ぐ必要がある。202は発行前の変更を扱う。|src/control-server/analysis/initial-analysis.ts:968、src/control-server/analysis/initial-analysis.ts:1012、requirements/08-maps.md:138: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|245|未判定|不正な永続claim結果を拒否するが、列挙されたProxyやaccessor等が本番storeから返る経路と近接テストの代替範囲が未確認。|src/control-server/analysis/initial-analysis.ts:824、src/control-server/analysis/initial-analysis.ts:842: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|267|残す|先行配信が受理された後に再試行がSAFE_STOPすると、受理済みBindingの失効を防ぐ必要がある。298とは失効を試みる側が異なる。|src/control-server/analysis/initial-analysis.ts:839、src/control-server/analysis/initial-analysis.ts:858、requirements/05-local-runner.md:143: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|298|残す|先行attemptのSAFE_STOPが、後続attemptの開始または完了後に届くと、古いclaim versionで後続配信を失効させ得る。|src/control-server/analysis/initial-analysis.ts:858、tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:89: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|350|残す|配信結果不明や完了記録失敗後の再試行でBindingとsnapshotが変わると、重複指示や別対象への結果紐付けが起こり得る。|src/control-server/analysis/initial-analysis.ts:852、src/control-server/analysis/initial-analysis.ts:874、requirements/05-local-runner.md:143: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|378|残す|正常開始で認可済みRunnerと固定snapshotを委任しないと、解析対象や結果の紐付けが変わる。|src/control-server/analysis/initial-analysis.ts:994、src/control-server/analysis/initial-analysis.ts:1055、requirements/08-maps.md:74: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|429|残す|Runner Aの認可結果でRunner Bを指定した場合、照合が欠けると別Runnerに解析を委任し得る。|src/control-server/analysis/initial-analysis.ts:934、src/control-server/analysis/initial-analysis.ts:951、requirements/08-maps.md:138: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|439|未判定|認可結果のRunner ID欠落・不正値は拒否されるが、本番認可portの保証と代替テストが同じ境界を検証するか未確認。|src/control-server/analysis/initial-analysis.ts:951、tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:429: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|467|残す|発行BindingのRepository、Task、状態が要求と不一致なら、別対象または使用済みBindingへの委任を防ぐ必要がある。|src/control-server/analysis/initial-analysis.ts:1012、src/control-server/analysis/initial-analysis.ts:1018: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|493|未判定|descriptor読取順序とstatus再読取を固定するが、本番で読取間にstatusが変わるオブジェクトを受け取る根拠が未確認。正確な順序そのものは利用者影響を示さない。|src/control-server/analysis/initial-analysis.ts:324、src/control-server/analysis/initial-analysis.ts:739: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|516|未判定|不一致Bindingを後続property読取前に拒否するが、accessorやProxyを持つBindingが本番portから到達する根拠が未確認。拒否自体は467でも検証する。|src/control-server/analysis/initial-analysis.ts:627、tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:467: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|537|未判定|analysisModeのaccessorを実行せず拒否するが、本番Bindingにaccessorが存在する経路と、この防御を必要とする信頼境界は未確認。|src/control-server/analysis/initial-analysis.ts:324、src/control-server/analysis/initial-analysis.ts:669: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|549|残す|snapshot不整合、時刻・version・状態・権限の不正を通すと、古い基準や不適切な権限で解析を委任し得る。mapping側の検証はstart時の委任抑止まで同じではない。|src/control-server/analysis/initial-analysis.ts:688、src/control-server/analysis/initial-analysis.ts:701、tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts:37: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|569|未判定|SAFE_STOPで通常Bindingを失効しなければ使われない権限が残る。ただし本番compositionが永続claimを使う場合、この非claim分岐が到達可能か未確認。|src/control-server/analysis/initial-analysis.ts:810、src/control-server/analysis/initial-analysis.ts:824、src/auth/server-bootstrap.ts:1914: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|583|残す|開始時にProject Admin操作の認可や読取・Draft提出に限定した権限が欠けると、不要な操作権限を委任し得る。378は権限定数を参照し、具体的な許可一覧を独立に固定しない。|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:378、src/control-server/analysis/initial-analysis.ts:930、requirements/08-maps.md:134、requirements/08-maps.md:138: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|606|残す|認可後のreadinessが不成立ならBinding発行と委任を止める必要がある。|src/control-server/analysis/initial-analysis.ts:971、src/auth/server-bootstrap.ts:1915: 静的照合
- CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|619|残す|明示的なcode graph再解析フラグをreadinessへ渡さないと、再解析と初回解析の開始条件を取り違え得る。606はフラグを含まない。|src/control-server/analysis/initial-analysis.ts:973、src/auth/server-bootstrap.ts:1920、requirements/08-maps.md:76: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|328|残す|登録直後にサーバー発行ID、Owner、停止状態を永続化しないと、未設定RunnerがTaskを受領し得る。|src/control-server/persistence/runner-registration.ts:258、requirements/05-local-runner.md:46、requirements/05-local-runner.md:56: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|358|残す|登録HTTP経路で拒否、成功、再認証要求、障害と再試行を誤って返すとRunnerが登録状態を誤認する。repository単体の検証とは観測境界が異なる。|tests/unit/awop-05-02-runner-registration.test.ts:374、tests/unit/awop-05-02-runner-registration.test.ts:378: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|403|残す|クライアント指定のRunner、Owner、Projectを受け入れると登録主体を偽装し得る。421のOwner追加ケースだけでは3項目の扱いを同時に照合できない。|tests/unit/awop-05-02-runner-registration.test.ts:406、src/control-server/persistence/runner-registration.ts:258、requirements/05-local-runner.md:46: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|421|残す|改変・失効・別Origin等のPairing入力がRunner作成に至ると、無効な登録が成立する。|src/control-server/pairing-exchange.ts:319、requirements/05-local-runner.md:40、requirements/05-local-runner.md:44: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|456|未判定|内部storeの受理結果が別Originなら登録を停止するが、その不整合が本番storeから発生する経路と代替の検証範囲が未確認。|tests/unit/awop-05-02-runner-registration.test.ts:456、src/control-server/pairing-exchange.ts:319、src/control-server/persistence/runner-registration.ts:302: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|468|残す|登録応答喪失後の再送で別Runnerを作ると重複登録になる。PostgreSQL storeのreplay検証はrepositoryの返却契約までは同じでない。|src/control-server/persistence/runner-registration.ts:245、tests/integration/awop-05-02-pairing-store.test.ts:228: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|480|残す|Credential発行後の再送で同じ秘密を再発行すると、一度だけ返す境界が破れる。通常登録のreplay検証468とは異なる。|src/control-server/persistence/runner-registration.ts:322、src/control-server/persistence/runner-registration.ts:365、requirements/05-local-runner.md:46: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|496|残す|Ownerによる再認証でRunner IDを維持しCredentialを更新できないと、復旧不能または旧認証情報の継続利用につながる。|src/control-server/persistence/runner-registration.ts:412、requirements/05-local-runner.md:48、requirements/05-local-runner.md:121: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|521|残す|不正なOwner／Runner入力がstoreに渡ると、意図しない再認証コード発行や内部例外の露出につながり得る。|src/control-server/persistence/runner-registration.ts:378、src/control-server/pairing-exchange.ts:348: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|553|未判定|不正な内部exchange結果をunavailableに変換するが、本番exchangeから不正statusや例外getterが返る経路が未確認。|src/control-server/persistence/runner-registration.ts:378、src/control-server/persistence/runner-registration.ts:388: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|568|残す|同時登録の敗者がRunnerを作成すると、単回Pairingから複数Runnerが生じる。実DBのconditional consume検証はregistration repository全体の同時呼出しと同一ではない。|tests/unit/awop-05-02-runner-registration.test.ts:571、tests/integration/awop-05-02-pairing-store.test.ts:372、requirements/05-local-runner.md:44: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|590|残す|Runner永続化失敗時にPairingだけ消費すると、利用者が同じ登録を再試行できなくなる。実DB側はstoreのhandler rollbackを検証する。|src/control-server/persistence/runner-registration.ts:265、tests/integration/awop-05-02-pairing-store.test.ts:296: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|609|削除可|対象はメモリPairing fixture自身のin-progress fenceと失敗後の解放で、製品storeを呼ばない。製品の失敗後rollback・再試行は専用DBテストが扱う。fixtureを使う他ケースが製品の競合保証の証拠にならない点は維持する必要がある。|tests/unit/awop-05-02-runner-registration.test.ts:609、tests/integration/awop-05-02-pairing-store.test.ts:296: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|727|未判定|callback実行後にexchangeが拒否する組合せやcallbackなしの受理を検証するが、本番exchangeとstoreでその組合せが発生するか未確認。|tests/unit/awop-05-02-runner-registration.test.ts:727、src/control-server/persistence/runner-registration.ts:330、src/control-server/pairing-exchange.ts:319: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|754|残す|Credential発行依存が未設定または発行に失敗した際、登録処理や内部例外が漏れると利用者に誤った成功や内部情報を返し得る。|src/control-server/persistence/runner-registration.ts:325、src/control-server/persistence/runner-registration.ts:347、src/control-server/persistence/runner-registration.ts:361: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|769|未判定|1回のexchangeで既存と新規のcallbackが両方実行される場合のreplay優先を検証するが、本番storeで複数callbackが発生する根拠が未確認。|tests/unit/awop-05-02-runner-registration.test.ts:769、src/control-server/persistence/runner-registration.ts:337、src/control-server/persistence/pairing-code-store.ts:657: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|780|残す|Credential envelopeとexchangeのRunner、Owner、Origin、世代が食い違う場合に返却すると、別主体や復元世代に結び付いたCredentialを渡し得る。厳密なproperty読取順序自体は利用者向け要件と区別する。|src/control-server/persistence/runner-registration.ts:139、src/control-server/persistence/runner-registration.ts:371、src/control-server/persistence/runner-registration.ts:456、requirements/05-local-runner.md:46: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|833|残す|Runner ID生成に失敗した際にRunnerを作る、または内部詳細を露出すると、不正登録または内部情報漏出につながり得る。|src/control-server/persistence/runner-registration.ts:258、src/control-server/persistence/runner-registration.ts:295: 静的照合

## Findings

- 報告（未検証）: 判定の対象は指定36宣言であり、各行を1回ずつ報告した。
- 報告（未検証）: 削除可とした609はfixtureそのものの検査であり、実DBテストを実行したという意味ではない。
- 報告（未検証）: requirements/ の参照は契約で指定されたspecリポジトリの相対パス。実DBテストを含め、実行検証は行っていない。

## Follow-up

- 未判定10件について、本番compositionから対象port、storeの戻り値・callbackの生成経路と近接テストのassertionを限定照合する。特に可変オブジェクト、Proxy／accessor、複数callbackが実際に到達可能か確認する。
