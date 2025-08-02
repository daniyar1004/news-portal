from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, FileResponse
from pydantic import BaseModel
from typing import List, Optional
import random
from datetime import datetime
import json
import uuid

app = FastAPI(title="News Portal API", version="1.0.0")

# Модели данных
class News(BaseModel):
    id: str
    title: str
    content: str
    category: str
    timestamp: datetime
    author: str = "Редакция NewsHub"

class NewsCreate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None

# Хранилище новостей в памяти
news_storage: List[News] = []

# Шаблоны для генерации новостей
NEWS_TEMPLATES = {
    "Технологии": {
        "titles": [
            "Представлена новая революционная технология искусственного интеллекта",
            "Крупная IT-компания анонсировала прорыв в квантовых вычислениях", 
            "Запущена первая коммерческая миссия на Марс",
            "Создан первый в мире квантовый интернет",
            "Разработан новый тип солнечных батарей с КПД 95%",
            "Представлен революционный чип для нейроморфных вычислений",
            "Создана первая полностью автономная умная фабрика"
        ],
        "contents": [
            "Исследователи достигли значительного прогресса в области машинного обучения, что может кардинально изменить подход к решению сложных задач. Новая архитектура нейронных сетей показывает результаты, превосходящие все существующие модели.",
            "Новая разработка обещает революционизировать вычислительные возможности и открыть новые горизонты для научных исследований. Квантовые процессоры смогут решать задачи за секунды, на которые обычным компьютерам потребовались бы годы.",
            "Этот шаг знаменует начало новой эры в освоении космоса и может стать основой для будущей колонизации других планет. Миссия включает доставку научного оборудования и материалов для строительства базы.",
            "Технология позволит создать абсолютно защищенную сеть передачи данных, что критически важно для безопасности. Квантовая криптография обеспечит невзламываемую защиту информации.",
            "Инновационная технология может значительно ускорить переход к возобновляемым источникам энергии. Новые панели работают даже в условиях низкой освещенности и имеют срок службы более 50 лет."
        ]
    },
    "Наука": {
        "titles": [
            "Ученые открыли новый вид животных в глубинах океана",
            "Создана вакцина от редкого генетического заболевания",
            "Обнаружена новая экзопланета в обитаемой зоне", 
            "Разработан метод регенерации нервных клеток",
            "Найдены следы древней цивилизации",
            "Открыт новый антибиотик против супербактерий",
            "Создан искусственный фотосинтез для очистки воздуха"
        ],
        "contents": [
            "Морские биологи обнаружили уникальные формы жизни, которые могут пролить свет на эволюцию и адаптацию организмов к экстремальным условиям. Новые виды обитают на глубине более 6000 метров.",
            "Медицинский прорыв дает надежду тысячам пациентов по всему миру и открывает новые возможности для генной терапии. Клинические испытания показали 95% эффективность лечения.",
            "Открытие расширяет наше понимание о возможности существования жизни во Вселенной и мотивирует дальнейшие космические исследования. Планета находится в 40 световых годах от Земли.",
            "Революционная методика может помочь в лечении травм спинного мозга и нейродегенеративных заболеваний. Первые испытания на животных показали полное восстановление поврежденных нейронов.",
            "Археологическая находка переписывает историю человечества и раскрывает новые факты о древних цивилизациях. Возраст артефактов оценивается в 12000 лет."
        ]
    },
    "Экономика": {
        "titles": [
            "Новая криптовалюта достигла рекордных показателей",
            "Запущен крупнейший проект зеленой энергетики",
            "Центральный банк объявил о новой денежно-кредитной политике",
            "Подписано историческое торговое соглашение",
            "Стартап привлек рекордные инвестиции",
            "Открылся новый международный финансовый центр",
            "Представлена революционная блокчейн-платформа"
        ],
        "contents": [
            "Новая цифровая валюта показывает стабильный рост и привлекает внимание крупных инвесторов. Эксперты прогнозируют дальнейший рост популярности децентрализованных финансов.",
            "Масштабный проект по развитию возобновляемой энергетики создаст тысячи рабочих мест и значительно снизит углеродный след региона. Инвестиции составляют 10 миллиардов долларов.",
            "Новые меры направлены на стимулирование экономического роста и контроль инфляции. Ключевая ставка изменена впервые за последние два года.",
            "Соглашение откроет новые возможности для международной торговли и укрепит экономические связи между странами. Ожидается рост товооборота на 30%.",
            "Инновационная компания получила финансирование в размере 500 миллионов долларов для развития AI-технологий. Это крупнейшая сделка в сфере высоких технологий за год."
        ]
    }
}

def generate_random_news() -> News:
    """Генерирует случайную новость"""
    category = random.choice(list(NEWS_TEMPLATES.keys()))
    template = NEWS_TEMPLATES[category]
    
    title = random.choice(template["titles"])
    content = random.choice(template["contents"])
    
    return News(
        id=str(uuid.uuid4()),
        title=title,
        content=content,
        category=category,
        timestamp=datetime.now()
    )

# Подключаем статические файлы
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/", response_class=HTMLResponse)
async def read_root():
    """Главная страница"""
    return FileResponse('static/index.html')

@app.get("/api/news", response_model=List[News])
async def get_news():
    """Получить все новости"""
    return sorted(news_storage, key=lambda x: x.timestamp, reverse=True)

@app.post("/api/news", response_model=News)
async def create_news(news_data: NewsCreate):
    """Создать новость"""
    if news_data.title and news_data.content and news_data.category:
        # Создаем новость с переданными данными
        news = News(
            id=str(uuid.uuid4()),
            title=news_data.title,
            content=news_data.content,
            category=news_data.category,
            timestamp=datetime.now()
        )
    else:
        # Генерируем случайную новость
        news = generate_random_news()
    
    news_storage.append(news)
    return news

@app.post("/api/news/generate", response_model=News)
async def generate_news():
    """Сгенерировать случайную новость"""
    news = generate_random_news()
    news_storage.append(news)
    return news

@app.delete("/api/news")
async def clear_news():
    """Очистить все новости"""
    global news_storage
    news_storage = []
    return {"message": "Все новости удалены"}

@app.delete("/api/news/{news_id}")
async def delete_news(news_id: str):
    """Удалить конкретную новость"""
    global news_storage
    news_storage = [news for news in news_storage if news.id != news_id]
    return {"message": f"Новость {news_id} удалена"}

@app.get("/api/stats")
async def get_stats():
    """Получить статистику"""
    if not news_storage:
        return {"total": 0, "by_category": {}}
    
    by_category = {}
    for news in news_storage:
        by_category[news.category] = by_category.get(news.category, 0) + 1
    
    return {
        "total": len(news_storage),
        "by_category": by_category,
        "latest": news_storage[-1].timestamp if news_storage else None
    }

# Добавляем несколько начальных новостей при запуске
@app.on_event("startup")
async def startup_event():
    """Инициализация при запуске"""
    from datetime import timedelta
    for _ in range(5):
        news = generate_random_news()
        # Устанавливаем случайное время в прошлом (до 2 часов назад)
        news.timestamp = datetime.now() - timedelta(minutes=random.randint(1, 120))
        news_storage.append(news)

# Запуск сервера
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)