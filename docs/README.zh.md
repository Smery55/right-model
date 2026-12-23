# right-model

**为每个请求自动选择合适的 Claude 模型和投入程度。** 一个 Claude Code mod：简单问题用 Haiku，正经工作用 Opus，选了什么始终一目了然。

![三次请求之后输入框上方的状态条](../assets/bar.png)

## 安装

在终端的 Claude Code 会话中：

```
/plugin install right-model --marketplace Smery55/right-model
```

在桌面应用中：点击输入框旁的 **+**，选择 **Plugins**，在 **Add marketplace** 中填入 `Smery55/right-model`，再点 **Add plugin**。然后开始一个新对话。

## 功能

- **模型**：在对话的第一个请求时选定。之后只会升级，不会降级，因为切换模型会让 Claude 重新读取整个对话。你在选择器中选的模型始终是上限。
- **投入程度**：每个请求都会调整。
- **子代理**：每个子代理都有自己的模型和投入程度。
- **更轻 / 更强**：修正选择。mod 会从你最近 12 次修正中学习。
- **✦ 改进**：把草稿改写成清晰完整的请求。绝不会替你发送，点击 **撤销** 即可恢复原文。
- **`/right-model improve`** 后接你的草稿：从第一条消息起就能同样改写。对话开始之前，桌面应用中该栏的按钮不可用。
- **`/right-model stats`**：显示最近 30 天 mod 做了哪些改动。
- **语言**：跟随你的电脑。内置 36 种语言，其他语言由 Claude 翻译一次后保存。

## 设置

在终端的 `/config` 中：`profile`（`balanced`；`savings` 使用更轻的模型；`quality` 思考更多）和 `language`（`auto`，或 `zh` 这样的语言代码）。

## 费用与数据

每个请求会先短暂调用一次 Haiku，**改进** 会调用 Opus，这些调用计入你的用量。一切都通过你自己的 Claude Code 会话进行，没有其他服务器。日志只保存在你的电脑上，不包含请求内容。

## 关闭或移除

仅对当前对话关闭：输入 `/right-model` 或点击圆点；彻底移除：`claude plugin uninstall right-model`。

完整说明请见[英文页面](../README.md)。
