# Protocolのローカル生成物更新

- 現行Protocolソースと検証済み生成元を照合し、変更されていた生成物と追加された生成物をProtocol本体およびControl Plane・Runner・Webのローカル依存へ反映した。
- 4箇所の生成物72ファイルすべての内容一致を確認し、各利用側でcommon・runner-api・browser-apiの読込が成功した。
- package／lockfileの固定先は変更していない。クリーン再InstallやHosted CIで現行Protocolを使うには、固定先を更新できる状態が別途必要である。Commit、Push、公開、Deployは行っていない。
