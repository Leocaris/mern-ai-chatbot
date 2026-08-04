Retrieval-Augmented Generation (RAG) AI Assistant that provides context-aware responses by combining Large Language Models (LLMs) with document retrieval. Instead of relying only on the model's built-in knowledge, it retrieves relevant information from a knowledge base before generating responses, resulting in more accurate and reliable answers.

## 🚀 Features

- 💬 AI-powered conversational interface
- 📚 Retrieval-Augmented Generation (RAG)
- 🔍 Semantic document retrieval
- ⚡ Real-time response generation
- 🖥️ Modern React frontend
- 🔐 Secure backend API architecture
- 📁 Modular and scalable project structure

---

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- HTML5
- CSS3
- JavaScript

### Backend
- Python
- Flask
- REST API

### AI & Machine Learning
- LangChain
- ChromaDB
- Ollama
- Google Gemini API *(if applicable)*
- Sentence Transformers *(if applicable)*

---

## 📂 Project Structure

```
RAG-AI-Assistant/
│
├── Backend/
│   ├── app.py
│   ├── routes/
│   ├── utils/
│   ├── models/
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
└── README.md
```

---

## ⚙️ How It Works

1. User submits a query.
2. The backend searches the vector database for relevant documents.
3. Retrieved context is combined with the user's query.
4. The LLM generates a context-aware response.
5. The response is displayed in the React frontend.

---

## 📦 Installation

### Clone the repository

```bash
git clone https://github.com/Leocaris/RAG-AI-Assistant.git
```

### Backend

```bash
cd Backend

pip install -r requirements.txt

python app.py
```

### Frontend

```bash
cd frontend

npm install

npm run dev
```

---


## 🎯 Future Improvements

- User authentication
- Conversation history
- PDF and document upload
- Multiple LLM support
- Voice input and output
- Cloud deployment
- Improved retrieval accuracy

---

## 📖 Learning Outcomes

This project helped me gain practical experience with:

- Retrieval-Augmented Generation (RAG)
- Large Language Models (LLMs)
- Prompt engineering
- Vector databases
- REST API development
- Full-stack application development
- React and Flask integration

