# test-case-audit2-cp-project-read-api 実行Summary

- Task: test-case-audit2-cp-project-read-api
- Worker: slot-2
- Attempt: 9cb7191c-4cd3-484c-9701-e3f37a1f0014
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:11:45.566Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の43宣言を個別に整理した。Mapの正常投影1件は近接するHTTPテストで代替されるが、画面側の実際の取得先は指定された読み取り範囲に含まれないため確認できず、全体の監査は未完了。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。テストや実アプリ、DBは実行していない。
- CASE|tests/baseline-analysis-api/route.test.ts|300|残す|開始成功時の202と機密メタデータの除外に加え、不正なTask付き要求を400で拒否する。回帰すると内部情報の露出や意図しない開始が起こり得る|tests/baseline-analysis-api/route.test.ts:330、tests/baseline-analysis-api/route.test.ts:351、src/app/api/projects/[projectId]/baseline-analysis/route-implementation.ts:624: 静的照合
- CASE|tests/baseline-analysis-api/route.test.ts|363|残す|既存Draftを再開する結果を200とDraft識別子で返す。壊れると開始済み解析を再開できない|tests/baseline-analysis-api/route.test.ts:394、requirements/09-interface-and-artifacts.md:97: 静的照合
- CASE|tests/baseline-analysis-api/route.test.ts|422|残す|CSRF欠落と非Adminの開始をそれぞれ403にする。壊れると不正な開始を許す|tests/baseline-analysis-api/route.test.ts:431、tests/baseline-analysis-api/route.test.ts:447、requirements/08-maps.md:134: 静的照合
- CASE|tests/baseline-analysis-api/route.test.ts|487|残す|開始・再開結果の識別子、能力、バージョンが不正なら503にする。壊れると異なる対象や不正な権限の結果を返す|tests/baseline-analysis-api/route.test.ts:487、src/app/api/projects/[projectId]/baseline-analysis/route-implementation.ts:624: 静的照合
- CASE|tests/baseline-analysis-api/route.test.ts|518|残す|開始・再開とTask有無の組合せでバージョンと公開フィールドを検証する。壊れると必要な値の欠落や内部情報の露出が起こる|tests/baseline-analysis-api/route.test.ts:519、tests/baseline-analysis-api/route.test.ts:529: 静的照合
- CASE|tests/baseline-analysis-api/route.test.ts|544|残す|開始時の期限と再開時のDraftを別々に検証する。壊れると不正な期限やDraft状態を成功として返す|tests/baseline-analysis-api/route.test.ts:545、tests/baseline-analysis-api/route.test.ts:551: 静的照合
- CASE|tests/baseline-analysis-api/route.test.ts|564|未判定|Proxyのプロパティ検査順と回数を固定する。通常の永続化結果でその順序差が観測可能な故障になるか、実際の生成元と契約の照合が不足している|tests/baseline-analysis-api/route.test.ts:583、tests/baseline-analysis-api/route.test.ts:594: 順序契約の根拠が不足
- CASE|tests/baseline-analysis-api/route.test.ts|615|未判定|改変された配列メソッドの例外優先順位と拒否結果の読取順を検査する。製品経路でそのような値が渡る条件と必要な代替検証を確認できていない|tests/baseline-analysis-api/route.test.ts:615、tests/baseline-analysis-api/route.test.ts:627: 到達可能性の根拠が不足
- CASE|tests/baseline-analysis-api/route.test.ts|642|残す|Draftの取得・編集・提出・確定でProject scope、監査主体、競合を扱う。壊れると誤った主体の更新や古い状態の確定が起こり得る|tests/baseline-analysis-api/route.test.ts:658、tests/baseline-analysis-api/route.test.ts:685、requirements/08-maps.md:146: 静的照合
- CASE|tests/baseline-analysis-api/route.test.ts|743|残す|実際に発行された競合と偽造エラーを409・403・503に分類する。壊れると画面が障害を競合と誤認する|tests/baseline-analysis-api/route.test.ts:752、tests/baseline-analysis-api/route.test.ts:762: 静的照合
- CASE|tests/baseline-analysis-api/route.test.ts|774|残す|角括弧を含む相対パスを持つDraftをGETで取得する。壊れると動的ルートを含むRepositoryのDraft表示が失敗する|tests/baseline-analysis-api/route.test.ts:780、tests/baseline-analysis-api/route.test.ts:802: 静的照合
- CASE|tests/baseline-analysis-api/route.test.ts|811|残す|未認証GETとViewerによる確定を403にし、変更を行わない。壊れると権限外の閲覧や確定が起こり得る|tests/baseline-analysis-api/route.test.ts:820、tests/baseline-analysis-api/route.test.ts:826、requirements/08-maps.md:146: 静的照合
- CASE|tests/baseline-analysis-api/route.test.ts|841|残す|別Projectや機密らしい内容のDraft取得を503、不正編集を400にする。壊れると情報露出や不正内容の保存が起こり得る|tests/baseline-analysis-api/route.test.ts:849、tests/baseline-analysis-api/route.test.ts:858、tests/baseline-analysis-api/route.test.ts:874: 静的照合
- CASE|tests/baseline-analysis-api/route.test.ts|885|残す|不正な認可結果では開始前に503、非Adminでは403としてI/Oを止める。壊れると別主体や別Projectで解析を開始し得る|tests/baseline-analysis-api/route.test.ts:885、tests/baseline-analysis-api/route.test.ts:911: 静的照合。プロパティ読取順の必要性は別途未検証
- CASE|tests/baseline-analysis-api/route.test.ts|928|残す|不正なDraft認可結果を503にし、repository I/Oを止める。壊れると別主体・別ProjectのDraftを読む可能性がある|tests/baseline-analysis-api/route.test.ts:928、tests/baseline-analysis-api/route.test.ts:957: 静的照合。プロパティ読取順の必要性は別途未検証
- CASE|tests/project-maps/map-read-api.test.ts|178|削除可|同じrows()をmapProjectMapRowsに通した正常投影は292行のHTTP 200本文がNode・relation・confirmed evidenceまで比較する。投影漏れは同テストで観測できる|tests/project-maps/map-read-api.test.ts:178、tests/project-maps/map-read-api.test.ts:292、tests/project-maps/map-read-api.test.ts:338: 近接テストと取得元・期待値を比較
- CASE|tests/project-maps/map-read-api.test.ts|189|残す|stale、別Project、別Versionの永続行を拒否する。壊れると古いMapや他Projectの情報を表示し得る|tests/project-maps/map-read-api.test.ts:189、src/control-server/persistence/project-map-read-model-mapping.ts:628: 静的照合
- CASE|tests/project-maps/map-read-api.test.ts|228|残す|未確定Evidenceを投影拒否する。壊れると未確定の根拠を確定済みとして表示し得る|tests/project-maps/map-read-api.test.ts:228、requirements/08-maps.md:199: 静的照合
- CASE|tests/project-maps/map-read-api.test.ts|245|残す|別Projectの投影や絶対パスをserializerが拒否する。壊れると境界外情報やローカルパスが露出する|tests/project-maps/map-read-api.test.ts:245、src/app/api/projects/[projectId]/maps/route-serialization.ts:270: 静的照合
- CASE|tests/project-maps/map-read-api.test.ts|265|残す|自己参照relationの種類と不正識別子を検証し、安全なフィールドのみ返す。壊れると不正グラフや余分な情報が表示される|tests/project-maps/map-read-api.test.ts:265、src/app/api/projects/[projectId]/maps/route-serialization.ts:153: 静的照合
- CASE|tests/project-maps/map-read-api.test.ts|292|残す|Map GETの正常・空・未認証・read失敗を200・403・503で区別する。壊れると画面が空Mapと障害や権限エラーを区別できない|tests/project-maps/map-read-api.test.ts:292、tests/project-maps/map-read-api.test.ts:350、src/app/api/projects/[projectId]/maps/route-implementation.ts:51: Control Plane側のHTTP経路を照合。画面側の実取得先は未確認
- CASE|tests/project-maps/map-read-api.test.ts|382|残す|同一immutable snapshotからの繰越Evidenceを表示し、不一致を拒否する。壊れると別snapshotの根拠を現在のMapに結び付ける|tests/project-maps/map-read-api.test.ts:382、tests/project-maps/map-read-api.test.ts:398: 静的照合
- CASE|tests/project-maps/map-read-api.test.ts|408|残す|不正なALLOWED認可結果でMap読取前に503を返す。壊れると不正なscopeでMap I/Oが行われ得る|tests/project-maps/map-read-api.test.ts:408、src/app/api/projects/[projectId]/maps/route-input.ts:184: 静的照合
- CASE|tests/project-maps/map-read-api.test.ts|460|残す|Project所有の初期解析Evidenceとコピーを正規化して一度だけ返す。壊れると根拠の重複や参照不整合が起こる|tests/project-maps/map-read-api.test.ts:460、tests/project-maps/map-read-api.test.ts:471: 静的照合
- CASE|tests/project-maps/map-read-api.test.ts|479|残す|複数回コピーしたEvidenceを行順によらず元の参照に解決する。壊れるとrelationがコピー先を指し、根拠が重複する|tests/project-maps/map-read-api.test.ts:479、tests/project-maps/map-read-api.test.ts:486: 静的照合
- CASE|tests/project-maps/map-read-api.test.ts|490|残す|コピー元の欠落やdigest・所有関係の不一致を拒否する。壊れると異なる根拠を同一と扱う|tests/project-maps/map-read-api.test.ts:490、tests/project-maps/map-read-api.test.ts:513: 静的照合
- CASE|tests/project-maps/map-read-api.test.ts|526|残す|正常な別Repositoryまたは別Map種別のsnapshot間コピーを拒否する。壊れると別グループのEvidenceが混入する|tests/project-maps/map-read-api.test.ts:526、tests/project-maps/map-read-api.test.ts:532: 静的照合
- CASE|tests/project-maps/map-read-api.test.ts|544|残す|Evidenceコピーの自己参照と循環を拒否する。壊れると正規化不能な系譜が読取を妨げる|tests/project-maps/map-read-api.test.ts:544: 静的照合
- CASE|tests/project-maps/map-read-api.test.ts|559|残す|コピーでない別Evidenceと承認済み適用を正規化後も保持する。壊れると有効な根拠が画面から消える|tests/project-maps/map-read-api.test.ts:559、tests/project-maps/map-read-api.test.ts:575: 静的照合
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|172|残す|Project・Taskのscope不一致を拒否し、内部情報を除外する。壊れると他Project情報やraw logが露出する|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:172、src/app/api/projects/dashboard-read/route-serialization.ts:1: 静的照合
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|226|残す|Task状態とwaitingの不整合や別Taskのcleanupを拒否する。壊れると誤った解除条件やcleanup操作を表示し得る|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:226、requirements/09-interface-and-artifacts.md:73: 静的照合。読取順の必要性は別途未検証
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|264|未判定|retryAtの有無・日時の受理に加えてdescriptor読取回数を固定する。通常のRead Modelからの到達性と、受理判定を保持する代替テストの確認が不足している|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:264: 代替と到達可能性の根拠が不足
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|285|未判定|optional値の受理、artifact可視性、重複Task拒否とdescriptor読取回数を同時に検査する。各挙動の代替を分解して照合できていない|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:285、tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:303: 必要な代替の照合が不足
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|308|残す|Project一覧、Dashboard、Task DetailのGET成功と対象IDを確認する。壊れると異なる読取APIのいずれかが正常表示できない|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:308、tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:319、tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:330: Control Plane側を照合。画面側の実取得先は未確認
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|343|残す|既存Sessionの一覧GETが不足するCSRF Cookieを設定し、既存Cookieは維持、未認証には発行しない。壊れると以降の操作が失敗する|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:343: 静的照合
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|376|未判定|実Session属性とclass型Read Modelをrouteに組み立てる。実production wiringを通る代替テストと、構築成功だけで検出できる具体的故障の照合が不足している|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:376、src/auth/server-bootstrap.ts:1672: 代替の照合が不足
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|414|残す|Prisma rootとtransaction facadeでDashboardとroleの構成を分け、明示的な依存注入を保持する。壊れると本番の読取機能が未構成になる可能性がある|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:414、src/auth/server-bootstrap.ts:1672: 静的照合
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|459|残す|未認証一覧は403、未認証Dashboardと認可拒否Taskは404にする。壊れると存在の秘匿や画面のエラー判定が変わる|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:459、tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:473: 異なるAPIとHTTP状態を比較
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|484|残す|不存在・脱退・無効・別主体のmembershipでは権限読取前に初期解析設定を拒否する。壊れると失効済み利用者の設定が利用され得る|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:484、requirements/09-interface-and-artifacts.md:87: 静的照合
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|499|未判定|Dashboard GETがreadDashboardを1回呼ぶことを検査するが、mutation依存の不存在自体は観測していない。308行の成功確認との比較だけでは読取回数を削除可能な内部詳細と断定できない|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:499、tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:319: 読取回数の契約と代替の根拠が不足
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|521|残す|Read Modelがwaiting、Gate、Artifact、検証、Runnerなどを結合する。壊れると実行判断に必要な状態を誤表示する|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:711、requirements/09-interface-and-artifacts.md:48、requirements/09-interface-and-artifacts.md:128: 静的照合
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|731|残す|不正なALLOWEDを503、DENIEDを404とし読取しない。壊れると認可不整合による情報露出や権限エラーの誤分類が起こる|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:731、tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:753: 静的照合
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|759|未判定|DENIED結果のALLOWED専用getterを読まず404を返す。731行もDENIEDの404とI/O停止を検証するが、getterが実製品で存在し得るかと、この追加条件の必要性が未確認|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:759、tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:731: 到達可能性と代替の根拠が不足

## Findings

- 報告（未検証）: 画面を所有するawop-webはread_scopeに含まれないため、画面が実際に消費するAPIとその権限エラー処理を確認できていない。Control Plane側のMap、Dashboard、Task Detailについてはテストで観測するHTTP状態を区別した。
- 報告（未検証）: 削除可としたMap正常投影は、同じrows()から同じmapProjectMapRowsを呼ぶ292行のHTTPテストが、200本文内のNode、relation、confirmed evidenceを照合することに基づく。
- 報告（未検証）: 要件文書には初期解析開始について、requirements/08-maps.md:136の明示操作とrequirements/09-interface-and-artifacts.md:87の自動開始という異なる記述がある。今回のAPIテストの要否判断では、後者の画面実装や仕様の優先関係を推測していない。

## Follow-up

- awop-webの該当画面とAPIクライアントを読み取り範囲に追加し、実取得先と403・404・503の処理を照合する。
- 未判定のdescriptor順序・回数について、実際のRead Modelや認可結果の生成元と近接テストを照合し、必要な振る舞いを維持できる具体的な代替を特定する。
